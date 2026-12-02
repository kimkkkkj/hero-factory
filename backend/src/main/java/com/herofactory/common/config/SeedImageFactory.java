package com.herofactory.common.config;

import java.awt.*;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.util.Random;

/**
 * 상점 시드 상품 이미지를 코드로 그린다(외부 이미지 다운로드 없음).
 * 좌우 대칭 픽셀 스프라이트를 시드로 만들어 카테고리별 구도로 배치한다.
 */
public final class SeedImageFactory {

    private static final Color[][] PALETTES = {
            {new Color(0x1F2BFF), new Color(0x7B8CFF), new Color(0xFFD23F), new Color(0x0B0D2E)},
            {new Color(0x2EC4B6), new Color(0xCBF3F0), new Color(0xFF9F1C), new Color(0x0E2A2A)},
            {new Color(0x8E44AD), new Color(0xD7BDE2), new Color(0xF1C40F), new Color(0x1C0F26)},
            {new Color(0xE63946), new Color(0xF1FAEE), new Color(0x457B9D), new Color(0x1D3557)},
            {new Color(0x6A994E), new Color(0xA7C957), new Color(0xF2E8CF), new Color(0x1B2A12)},
            {new Color(0xFF6B6B), new Color(0xFFE66D), new Color(0x4ECDC4), new Color(0x292F36)},
            {new Color(0x3A86FF), new Color(0x8338EC), new Color(0xFFBE0B), new Color(0x0D1321)},
    };

    private SeedImageFactory() {}

    public static BufferedImage render(String category, long seed, int size) {
        Random rnd = new Random(seed);
        Color[] pal = PALETTES[(int) Math.floorMod(seed, PALETTES.length)];
        BufferedImage img = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setPaint(new GradientPaint(0, 0, pal[3], size, size, blend(pal[3], pal[0], 0.35f)));
        g.fillRect(0, 0, size, size);
        // 은은한 모눈(원본 캔버스 모눈 콘셉트)
        g.setColor(new Color(255, 255, 255, 14));
        for (int i = 0; i < size; i += size / 16) {
            g.drawLine(i, 0, i, size);
            g.drawLine(0, i, size, i);
        }
        boolean[][] sprite = sprite(rnd, 12);
        Color[] colors = {pal[0], pal[1], pal[2]};
        int[][] shade = shading(rnd, 12);

        switch (category) {
            case "SPRITE" -> grid(g, sprite, shade, colors, size, 4, 4, true);
            case "ANIMATION" -> grid(g, sprite, shade, colors, size, 4, 2, true);
            case "UI" -> ui(g, pal, size, rnd);
            default -> {
                int cell = size / 18;
                int off = (size - cell * 12) / 2;
                g.setColor(new Color(0, 0, 0, 60));
                g.fillOval(off + cell, off + cell * 12 - cell / 2, cell * 10, cell * 2);
                drawSprite(g, sprite, shade, colors, off, off - cell, cell);
            }
        }
        g.dispose();
        return img;
    }

    private static void grid(Graphics2D g, boolean[][] sprite, int[][] shade, Color[] colors, int size, int cols, int rows, boolean bob) {
        int cw = size / cols, ch = size / rows;
        int cell = Math.min(cw, ch) / 16;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                int i = r * cols + c;
                int dy = bob ? (int) Math.round(Math.sin(i * Math.PI / 2) * cell) : 0;
                int ox = c * cw + (cw - cell * 12) / 2;
                int oy = r * ch + (ch - cell * 12) / 2 + dy;
                g.setColor(new Color(255, 255, 255, 18));
                g.drawRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
                drawSprite(g, sprite, shade, colors, ox, oy, cell);
            }
        }
    }

    private static void ui(Graphics2D g, Color[] pal, int size, Random rnd) {
        int pad = size / 12;
        g.setColor(new Color(0, 0, 0, 120));
        g.fill(new RoundRectangle2D.Float(pad, pad, size - pad * 2, size - pad * 2, 28, 28));
        g.setStroke(new BasicStroke(3));
        g.setColor(pal[1]);
        g.draw(new RoundRectangle2D.Float(pad, pad, size - pad * 2, size - pad * 2, 28, 28));
        int barW = size - pad * 4;
        int y = pad * 2;
        Color[] barColors = {new Color(0xE63946), new Color(0x3A86FF), new Color(0xFFBE0B)};
        for (int i = 0; i < 3; i++) {
            g.setColor(new Color(255, 255, 255, 40));
            g.fillRoundRect(pad * 2, y, barW, size / 22, 12, 12);
            g.setColor(barColors[i]);
            g.fillRoundRect(pad * 2, y, (int) (barW * (0.45 + rnd.nextDouble() * 0.5)), size / 22, 12, 12);
            y += size / 14;
        }
        int slot = size / 9;
        int gap = slot / 5;
        int startX = (size - (slot * 4 + gap * 3)) / 2;
        for (int r = 0; r < 2; r++) {
            for (int c = 0; c < 4; c++) {
                int x = startX + c * (slot + gap), sy = y + gap + r * (slot + gap);
                g.setColor(new Color(255, 255, 255, 30));
                g.fillRoundRect(x, sy, slot, slot, 10, 10);
                g.setColor(pal[(r * 4 + c) % 3]);
                g.setStroke(new BasicStroke(2));
                g.drawRoundRect(x, sy, slot, slot, 10, 10);
                if (rnd.nextBoolean()) g.fillOval(x + slot / 4, sy + slot / 4, slot / 2, slot / 2);
            }
        }
        int btnY = size - pad * 2 - size / 12;
        int btnW = (size - pad * 5) / 2;
        g.setColor(pal[0]);
        g.fillRoundRect(pad * 2, btnY, btnW, size / 12, size / 12, size / 12);
        g.setColor(pal[2]);
        g.fillRoundRect(pad * 3 + btnW, btnY, btnW, size / 12, size / 12, size / 12);
    }

    private static void drawSprite(Graphics2D g, boolean[][] s, int[][] shade, Color[] colors, int ox, int oy, int cell) {
        int n = s.length;
        for (int y = 0; y < n; y++) {
            for (int x = 0; x < n; x++) {
                if (!s[y][x]) continue;
                g.setColor(colors[shade[y][x]]);
                g.fillRect(ox + x * cell, oy + y * cell, cell, cell);
            }
        }
        // 테두리(외곽선)
        g.setColor(new Color(10, 10, 20));
        for (int y = 0; y < n; y++) {
            for (int x = 0; x < n; x++) {
                if (s[y][x]) continue;
                boolean edge = (x > 0 && s[y][x - 1]) || (x < n - 1 && s[y][x + 1]) || (y > 0 && s[y - 1][x]) || (y < n - 1 && s[y + 1][x]);
                if (edge) g.fillRect(ox + x * cell, oy + y * cell, cell, cell);
            }
        }
        // 눈
        int eyeY = n / 3;
        g.setColor(Color.WHITE);
        g.fillRect(ox + (n / 2 - 2) * cell, oy + eyeY * cell, cell, cell);
        g.fillRect(ox + (n / 2 + 1) * cell, oy + eyeY * cell, cell, cell);
    }

    private static boolean[][] sprite(Random rnd, int n) {
        boolean[][] s = new boolean[n][n];
        int half = n / 2;
        for (int y = 1; y < n - 1; y++) {
            for (int x = 1; x < half; x++) {
                double dist = Math.abs(y - n / 2.0) / n + (half - x) / (double) n;
                boolean on = rnd.nextDouble() > dist * 1.1;
                s[y][x] = on;
                s[y][n - 1 - x] = on;
            }
            s[y][half - 1] = s[y][half] = y > 1 && y < n - 2 || s[y][half - 1];
        }
        // 눈 자리 확보
        s[n / 3][n / 2 - 2] = s[n / 3][n / 2 + 1] = true;
        return s;
    }

    private static int[][] shading(Random rnd, int n) {
        int[][] sh = new int[n][n];
        for (int y = 0; y < n; y++) {
            for (int x = 0; x < n / 2; x++) {
                int v = y < n / 3 ? 1 : (rnd.nextDouble() < 0.15 ? 2 : 0);
                sh[y][x] = v;
                sh[y][n - 1 - x] = v;
            }
        }
        return sh;
    }

    private static Color blend(Color a, Color b, float t) {
        return new Color((int) (a.getRed() + (b.getRed() - a.getRed()) * t),
                (int) (a.getGreen() + (b.getGreen() - a.getGreen()) * t),
                (int) (a.getBlue() + (b.getBlue() - a.getBlue()) * t));
    }
}
