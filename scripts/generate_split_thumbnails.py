import os
from PIL import Image, ImageDraw, ImageFilter

def create_stepped_5_mockup(art_path, out_path):
    # Output size: 1200 x 1600 (3:4 aspect ratio)
    W, H = 1200, 1600
    canvas = Image.new('RGB', (W, H), '#111114')
    
    # Atmospheric lighting
    glow = Image.new('L', (W, H), 0)
    g_draw = ImageDraw.Draw(glow)
    for r in range(550, 0, -20):
        alpha = int((1.0 - r / 550.0) * 55)
        g_draw.ellipse((W//2 - r, H//2 - 80 - r, W//2 + r, H//2 - 80 + r), fill=alpha)
    glow_blurred = glow.filter(ImageFilter.GaussianBlur(80))
    glow_img = Image.new('RGB', (W, H), '#252532')
    canvas = Image.composite(glow_img, canvas, glow_blurred)

    art = Image.open(art_path).convert('RGB')
    
    # 5 Stepped Panels:
    panel_w = 196
    gap = 20
    total_w = 5 * panel_w + 4 * gap # 980 + 80 = 1060px
    start_x = (W - total_w) // 2
    
    # Stepped heights: [0.70, 0.85, 1.0, 0.85, 0.70]
    max_h = 960
    heights = [int(max_h * 0.70), int(max_h * 0.85), max_h, int(max_h * 0.85), int(max_h * 0.70)]
    center_y = H // 2 - 20
    
    # Crop and fit art to total_w x max_h
    art_w, art_h = art.size
    scale = max(total_w / art_w, max_h / art_h)
    new_w, new_h = int(art_w * scale), int(art_h * scale)
    art_scaled = art.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    crop_x = (new_w - total_w) // 2
    crop_y = (new_h - max_h) // 2
    art_cropped = art_scaled.crop((crop_x, crop_y, crop_x + total_w, crop_y + max_h))
    
    for i in range(5):
        pw = panel_w
        ph = heights[i]
        px = start_x + i * (panel_w + gap)
        py = center_y - ph // 2
        
        # Crop slice
        box = (i * (panel_w + gap), (max_h - ph) // 2, i * (panel_w + gap) + pw, (max_h - ph) // 2 + ph)
        panel_slice = art_cropped.crop(box)
        
        # Realistic floating drop shadow
        shadow = Image.new('RGBA', (pw + 70, ph + 70), (0, 0, 0, 0))
        s_draw = ImageDraw.Draw(shadow)
        s_draw.rectangle([35, 35, 35 + pw, 35 + ph], fill=(0, 0, 0, 180))
        shadow = shadow.filter(ImageFilter.GaussianBlur(20))
        canvas.paste(shadow, (px - 35, py - 35 + 14), shadow)
        
        # Edge bevel highlight
        framed = Image.new('RGB', (pw, ph), '#0A0A0C')
        framed.paste(panel_slice, (0, 0))
        framed_draw = ImageDraw.Draw(framed)
        framed_draw.rectangle([0, 0, pw - 1, ph - 1], outline='#3A3A48', width=2)
        
        canvas.paste(framed, (px, py))
        
    canvas.save(out_path, 'WEBP', quality=92)
    print(f'Created {out_path}')


def create_stepped_3_mockup(art_path, out_path):
    W, H = 1200, 1600
    canvas = Image.new('RGB', (W, H), '#111114')
    
    glow = Image.new('L', (W, H), 0)
    g_draw = ImageDraw.Draw(glow)
    for r in range(550, 0, -20):
        alpha = int((1.0 - r / 550.0) * 55)
        g_draw.ellipse((W//2 - r, H//2 - 80 - r, W//2 + r, H//2 - 80 + r), fill=alpha)
    glow_blurred = glow.filter(ImageFilter.GaussianBlur(80))
    glow_img = Image.new('RGB', (W, H), '#252532')
    canvas = Image.composite(glow_img, canvas, glow_blurred)

    art = Image.open(art_path).convert('RGB')
    
    panel_w = 320
    gap = 28
    total_w = 3 * panel_w + 2 * gap # 960 + 56 = 1016px
    start_x = (W - total_w) // 2
    
    max_h = 1020
    heights = [int(max_h * 0.82), max_h, int(max_h * 0.82)]
    center_y = H // 2 - 20
    
    art_w, art_h = art.size
    scale = max(total_w / art_w, max_h / art_h)
    new_w, new_h = int(art_w * scale), int(art_h * scale)
    art_scaled = art.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    crop_x = (new_w - total_w) // 2
    crop_y = (new_h - max_h) // 2
    art_cropped = art_scaled.crop((crop_x, crop_y, crop_x + total_w, crop_y + max_h))
    
    for i in range(3):
        pw = panel_w
        ph = heights[i]
        px = start_x + i * (panel_w + gap)
        py = center_y - ph // 2
        
        box = (i * (panel_w + gap), (max_h - ph) // 2, i * (panel_w + gap) + pw, (max_h - ph) // 2 + ph)
        panel_slice = art_cropped.crop(box)
        
        shadow = Image.new('RGBA', (pw + 70, ph + 70), (0, 0, 0, 0))
        s_draw = ImageDraw.Draw(shadow)
        s_draw.rectangle([35, 35, 35 + pw, 35 + ph], fill=(0, 0, 0, 180))
        shadow = shadow.filter(ImageFilter.GaussianBlur(20))
        canvas.paste(shadow, (px - 35, py - 35 + 14), shadow)
        
        framed = Image.new('RGB', (pw, ph), '#0A0A0C')
        framed.paste(panel_slice, (0, 0))
        framed_draw = ImageDraw.Draw(framed)
        framed_draw.rectangle([0, 0, pw - 1, ph - 1], outline='#3A3A48', width=2)
        
        canvas.paste(framed, (px, py))
        
    canvas.save(out_path, 'WEBP', quality=92)
    print(f'Created {out_path}')


def create_grid_matrix_mockup(art_path, out_path):
    W, H = 1200, 1600
    canvas = Image.new('RGB', (W, H), '#111114')
    
    glow = Image.new('L', (W, H), 0)
    g_draw = ImageDraw.Draw(glow)
    for r in range(550, 0, -20):
        alpha = int((1.0 - r / 550.0) * 55)
        g_draw.ellipse((W//2 - r, H//2 - 80 - r, W//2 + r, H//2 - 80 + r), fill=alpha)
    glow_blurred = glow.filter(ImageFilter.GaussianBlur(80))
    glow_img = Image.new('RGB', (W, H), '#252532')
    canvas = Image.composite(glow_img, canvas, glow_blurred)

    art = Image.open(art_path).convert('RGB')
    
    # 3x3 Grid Matrix
    cols, rows = 3, 3
    panel_w = 320
    panel_h = 320
    gap = 22
    total_w = cols * panel_w + (cols - 1) * gap # 960 + 44 = 1004px
    total_h = rows * panel_h + (rows - 1) * gap # 1004px
    start_x = (W - total_w) // 2
    start_y = (H - total_h) // 2 - 20
    
    art_w, art_h = art.size
    scale = max(total_w / art_w, total_h / art_h)
    new_w, new_h = int(art_w * scale), int(art_h * scale)
    art_scaled = art.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    crop_x = (new_w - total_w) // 2
    crop_y = (new_h - total_h) // 2
    art_cropped = art_scaled.crop((crop_x, crop_y, crop_x + total_w, crop_y + total_h))
    
    for r in range(rows):
        for c in range(cols):
            px = start_x + c * (panel_w + gap)
            py = start_y + r * (panel_h + gap)
            
            box = (c * (panel_w + gap), r * (panel_h + gap), c * (panel_w + gap) + panel_w, r * (panel_h + gap) + panel_h)
            panel_slice = art_cropped.crop(box)
            
            shadow = Image.new('RGBA', (panel_w + 60, panel_h + 60), (0, 0, 0, 0))
            s_draw = ImageDraw.Draw(shadow)
            s_draw.rectangle([30, 30, 30 + panel_w, 30 + panel_h], fill=(0, 0, 0, 160))
            shadow = shadow.filter(ImageFilter.GaussianBlur(16))
            canvas.paste(shadow, (px - 30, py - 30 + 10), shadow)
            
            framed = Image.new('RGB', (panel_w, panel_h), '#0A0A0C')
            framed.paste(panel_slice, (0, 0))
            framed_draw = ImageDraw.Draw(framed)
            framed_draw.rectangle([0, 0, panel_w - 1, panel_h - 1], outline='#3A3A48', width=2)
            
            canvas.paste(framed, (px, py))
            
    canvas.save(out_path, 'WEBP', quality=92)
    print(f'Created {out_path}')


def create_classic_horizon_mockup(art_path, out_path):
    W, H = 1200, 1600
    canvas = Image.new('RGB', (W, H), '#111114')
    
    glow = Image.new('L', (W, H), 0)
    g_draw = ImageDraw.Draw(glow)
    for r in range(550, 0, -20):
        alpha = int((1.0 - r / 550.0) * 55)
        g_draw.ellipse((W//2 - r, H//2 - 80 - r, W//2 + r, H//2 - 80 + r), fill=alpha)
    glow_blurred = glow.filter(ImageFilter.GaussianBlur(80))
    glow_img = Image.new('RGB', (W, H), '#252532')
    canvas = Image.composite(glow_img, canvas, glow_blurred)

    art = Image.open(art_path).convert('RGB')
    
    # 4 Horizon Panels
    panels_count = 4
    panel_w = 246
    panel_h = 820
    gap = 22
    total_w = panels_count * panel_w + (panels_count - 1) * gap # 984 + 66 = 1050px
    start_x = (W - total_w) // 2
    start_y = (H - panel_h) // 2 - 20
    
    art_w, art_h = art.size
    scale = max(total_w / art_w, panel_h / art_h)
    new_w, new_h = int(art_w * scale), int(art_h * scale)
    art_scaled = art.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    crop_x = (new_w - total_w) // 2
    crop_y = (new_h - panel_h) // 2
    art_cropped = art_scaled.crop((crop_x, crop_y, crop_x + total_w, crop_y + panel_h))
    
    for i in range(panels_count):
        px = start_x + i * (panel_w + gap)
        py = start_y
        
        box = (i * (panel_w + gap), 0, i * (panel_w + gap) + panel_w, panel_h)
        panel_slice = art_cropped.crop(box)
        
        shadow = Image.new('RGBA', (panel_w + 70, panel_h + 70), (0, 0, 0, 0))
        s_draw = ImageDraw.Draw(shadow)
        s_draw.rectangle([35, 35, 35 + panel_w, 35 + panel_h], fill=(0, 0, 0, 180))
        shadow = shadow.filter(ImageFilter.GaussianBlur(20))
        canvas.paste(shadow, (px - 35, py - 35 + 14), shadow)
        
        framed = Image.new('RGB', (panel_w, panel_h), '#0A0A0C')
        framed.paste(panel_slice, (0, 0))
        framed_draw = ImageDraw.Draw(framed)
        framed_draw.rectangle([0, 0, panel_w - 1, panel_h - 1], outline='#3A3A48', width=2)
        
        canvas.paste(framed, (px, py))
        
    canvas.save(out_path, 'WEBP', quality=92)
    print(f'Created {out_path}')


if __name__ == '__main__':
    os.makedirs('public/images/split-posters', exist_ok=True)
    
    # 1. 5-Stepped: Batman Gotham City Sunset / Rooftop
    batman_art = 'public/Posters/Fregoro_Studios_Batman_standing_on_Gothams_highest_rooftop_duri_33c23a87-b982-4d38-a47f-af0c820e944e.webp'
    create_stepped_5_mockup(batman_art, 'public/images/split-posters/stepped-5-split-poster.webp')
    
    # 2. 3-Stepped: Valentino Rossi #46 Monster Energy
    rossi_art = 'public/Posters/3 Split Poster.webp'
    create_stepped_3_mockup(rossi_art, 'public/images/split-posters/stepped-3-split-poster.webp')
    
    # 3. Grid Matrix: Miles Morales Marvel Spider-Man
    spiderman_art = 'public/Posters/Fregoro_Studios_Miles_Morales_Marvels_Spider_Man_game_character_0b07a660-89c2-4834-87e3-a122a2e93ec6.webp'
    create_grid_matrix_mockup(spiderman_art, 'public/images/split-posters/grid-matrix-split-poster.webp')
    
    # 4. Classic Horizon: 1970 Dodge Charger Cinematic Horizon
    dodge_art = 'public/Posters/Fregoro_Studios_Horizontal_cinematic_automotive_poster_1970_Dod_1c0fd255-a9c2-456a-b2a3-ecc95ce06d1e.webp'
    create_classic_horizon_mockup(dodge_art, 'public/images/split-posters/classic-horizon-split-poster.webp')
