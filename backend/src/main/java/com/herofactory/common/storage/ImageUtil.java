package com.herofactory.common.storage;

import com.herofactory.common.exception.ApiException;
import lombok.extern.slf4j.Slf4j;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;

/** 업로드 형식 검사와 목록용 썸네일(WebP, 실패 시 PNG) 생성. */
@Slf4j
public final class ImageUtil {

    public record Encoded(byte[] bytes, String ext, String contentType) {}

    private static volatile boolean webpBroken = false;

    private ImageUtil() {}

    /** PNG/JPG/WebP 매직 넘버로 실제 형식을 확인한다(확장자·Content-Type은 믿지 않는다). */
    public static String detectFormat(byte[] b) {
        if (b == null || b.length < 12) return null;
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "png";
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8) return "jpg";
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "webp";
        return null;
    }

    public static BufferedImage read(byte[] bytes) {
        try {
            BufferedImage img = ImageIO.read(new ByteArrayInputStream(bytes));
            if (img == null) throw ApiException.badRequest("이미지를 읽을 수 없습니다. PNG, JPG, WebP 파일을 올려 주세요.");
            return img;
        } catch (IOException e) {
            throw ApiException.badRequest("이미지를 읽을 수 없습니다. PNG, JPG, WebP 파일을 올려 주세요.");
        }
    }

    /** 어떤 입력 형식이든 PNG로 다시 인코딩한다(AI 서버 전달용). */
    public static byte[] toPng(byte[] bytes) {
        if ("png".equals(detectFormat(bytes))) return bytes;
        return writePng(read(bytes));
    }

    public static byte[] writePng(BufferedImage img) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            ImageIO.write(img, "png", out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    public static BufferedImage resize(BufferedImage src, int maxSide) {
        int w = src.getWidth(), h = src.getHeight();
        double scale = Math.min(1.0, (double) maxSide / Math.max(w, h));
        int nw = Math.max(1, (int) Math.round(w * scale)), nh = Math.max(1, (int) Math.round(h * scale));
        BufferedImage out = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.drawImage(src, 0, 0, nw, nh, null);
        g.dispose();
        return out;
    }

    /** 목록·썸네일용 축소본. WebP 인코더(네이티브)를 못 쓰는 환경이면 PNG로 대체한다. */
    public static Encoded thumbnail(byte[] original, int maxSide) {
        BufferedImage small = resize(read(original), maxSide);
        if (!webpBroken) {
            try {
                Iterator<ImageWriter> writers = ImageIO.getImageWritersByMIMEType("image/webp");
                if (writers.hasNext()) {
                    ImageWriter writer = writers.next();
                    ImageWriteParam param = writer.getDefaultWriteParam();
                    if (param.canWriteCompressed()) {
                        param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                        String[] types = param.getCompressionTypes();
                        if (types != null && types.length > 0) param.setCompressionType(types[0]);
                        param.setCompressionQuality(0.8f);
                    }
                    try (ByteArrayOutputStream out = new ByteArrayOutputStream();
                         MemoryCacheImageOutputStream ios = new MemoryCacheImageOutputStream(out)) {
                        writer.setOutput(ios);
                        writer.write(null, new IIOImage(small, null, null), param);
                        ios.flush();
                        writer.dispose();
                        return new Encoded(out.toByteArray(), "webp", "image/webp");
                    }
                }
            } catch (Throwable t) {
                webpBroken = true;
                log.warn("WebP 인코딩을 쓸 수 없어 PNG 썸네일로 대체합니다: {}", t.toString());
            }
        }
        return new Encoded(writePng(small), "png", "image/png");
    }

    public static String contentTypeOf(String path) {
        if (path == null) return "application/octet-stream";
        String p = path.toLowerCase();
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".zip")) return "application/zip";
        return "application/octet-stream";
    }
}
