import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateInvoicePdf } from '@/lib/invoice';
import { createClient } from '@/lib/supabase/server';
import { verifyInvoiceToken } from '@/lib/invoice-token';

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: params.id }, { publicOrderId: params.id }],
      },
      include: {
        user: true,
        items: true,
      },
    });

    if (!order) {
      return new NextResponse('Order not found', { status: 404 });
    }

    const { searchParams } = new URL(_request.url);
    const searchEmail = (searchParams.get('email') || '').toLowerCase().trim();
    const token = searchParams.get('token');
    const address = (order.shippingAddress as Record<string, string | undefined>) || {};
    const orderEmail = (address.email || order.user?.email || '').toLowerCase().trim();
    const isEmailVerifiedLink = Boolean(
      searchEmail &&
        orderEmail &&
        searchEmail === orderEmail &&
        verifyInvoiceToken(params.id, searchEmail, token),
    );

    // Auth check: Must be admin, staff, owner of the order, or carry a signed email link
    const isOwner = Boolean(user?.id && user.id === order.userId);
    const { isSuperAdminEmail } = await import('@/app/admin/lib/auth');
    let isAdmin = isSuperAdminEmail(user?.email);

    if (!isAdmin && user?.id) {
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      isAdmin = dbUser?.role === 'STAFF';
    }

    if (!isOwner && !isAdmin && !isEmailVerifiedLink) {
      return new NextResponse('Unauthorized: Please log in or provide verified email link', {
        status: 401,
      });
    }

    const format = searchParams.get('format') === 'a4' ? 'a4' : 'thermal';
    const pdfBuffer = await generateInvoicePdf(order, { format });
    const disposition = searchParams.get('print') === '1' ? 'inline' : 'attachment';

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposition}; filename="invoice-${order.publicOrderId || order.id}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Invoice generation error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
