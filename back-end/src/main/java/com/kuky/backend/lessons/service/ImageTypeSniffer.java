package com.kuky.backend.lessons.service;

import java.util.Optional;

/**
 * Detects the real image type from the file's leading bytes. The client's file name and
 * Content-Type are never trusted; anything that is not JPEG/PNG/GIF/WebP (SVG included) is empty.
 */
public final class ImageTypeSniffer {

    private ImageTypeSniffer() {}

    public static Optional<String> detect(byte[] d) {
        if (d == null) return Optional.empty();
        if (d.length >= 3 && (d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) {
            return Optional.of("image/jpeg");
        }
        if (startsWith(d, 0, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) {
            return Optional.of("image/png");
        }
        if (d.length >= 6 && ascii(d, 0, "GIF8") && (d[4] == '7' || d[4] == '9') && d[5] == 'a') {
            return Optional.of("image/gif");
        }
        if (d.length >= 12 && ascii(d, 0, "RIFF") && ascii(d, 8, "WEBP")) {
            return Optional.of("image/webp");
        }
        return Optional.empty();
    }

    private static boolean startsWith(byte[] d, int off, int... expected) {
        if (d.length < off + expected.length) return false;
        for (int i = 0; i < expected.length; i++) {
            if ((d[off + i] & 0xFF) != expected[i]) return false;
        }
        return true;
    }

    private static boolean ascii(byte[] d, int off, String s) {
        if (d.length < off + s.length()) return false;
        for (int i = 0; i < s.length(); i++) {
            if (d[off + i] != (byte) s.charAt(i)) return false;
        }
        return true;
    }
}
