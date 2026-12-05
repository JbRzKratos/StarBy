import type { MagazineDocument, MagazinePage, MagazineTemplate, MagazineTemplateMeta } from '@/types/magazine';
import { MAGAZINE_TEMPLATES } from '@/data/magazineTemplates';
import { MAGAZINE_TEMPLATE_CATALOG } from '@/data/magazineTemplates/catalog';

/**
 * Resolves a reliable, high-resolution or fallback thumbnail image URL for any magazine page.
 */
export function getPageThumbnail(
  page: MagazinePage | undefined | null,
  templateOrDoc?: MagazineTemplate | MagazineTemplateMeta | MagazineDocument | null,
  pageIndex: number = 0
): string {
  if (page) {
    // 1. Full-page background or canvas render element
    const bgEl = page.elements?.find(
      (e) =>
        e.placeholderKey === 'background-image' ||
        (e.frame && e.frame.x <= 1 && e.frame.y <= 1 && e.frame.width >= 99 && e.frame.height >= 99)
    );
    if (bgEl?.content && typeof bgEl.content === 'string') {
      if (bgEl.content.includes('_bg.png')) {
        return bgEl.content.replace('_bg.png', '_full.png');
      }
      return bgEl.content;
    }

    // 2. Direct backgroundImage on page
    if (page.backgroundImage) {
      return page.backgroundImage;
    }

    // 3. First valid image on page
    const imgEl = page.elements?.find((e) => e.type === 'image' && e.content);
    if (imgEl?.content && typeof imgEl.content === 'string') {
      return imgEl.content;
    }
  }

  // 4. Try resolving through the template
  const templateId =
    (templateOrDoc as MagazineDocument)?.templateId ||
    (templateOrDoc as MagazineTemplate)?.id ||
    '';

  const tpl =
    MAGAZINE_TEMPLATES.find((t) => t.id === templateId || t.slug === templateId) ||
    MAGAZINE_TEMPLATE_CATALOG.find((t) => t.id === templateId || t.slug === templateId) ||
    (templateOrDoc as MagazineTemplate | MagazineTemplateMeta);

  if (tpl) {
    if (pageIndex === 0 && tpl.coverImage) {
      return tpl.coverImage;
    }

    if (tpl.spreadPreviews && tpl.spreadPreviews[pageIndex - 1]) {
      return tpl.spreadPreviews[pageIndex - 1];
    }

    const tplPages = (tpl as MagazineTemplate).pages;
    if (tplPages && tplPages[pageIndex]) {
      const tPage = tplPages[pageIndex];
      const tBgEl = tPage.elements?.find(
        (e) =>
          e.placeholderKey === 'background-image' ||
          (e.frame && e.frame.x <= 1 && e.frame.y <= 1 && e.frame.width >= 99 && e.frame.height >= 99)
      );
      if (tBgEl?.content && typeof tBgEl.content === 'string') {
        return tBgEl.content.includes('_bg.png')
          ? tBgEl.content.replace('_bg.png', '_full.png')
          : tBgEl.content;
      }
    }

    if (tpl.coverImage) {
      return tpl.coverImage;
    }
  }

  // Default universal fallback
  return '/templates/canva/fashion-1/thumbnail.webp';
}
