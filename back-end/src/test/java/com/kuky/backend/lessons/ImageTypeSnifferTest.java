package com.kuky.backend.lessons;

import com.kuky.backend.lessons.service.ImageTypeSniffer;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ImageTypeSnifferTest {

    private static byte[] bytes(int... v) {
        byte[] b = new byte[v.length];
        for (int i = 0; i < v.length; i++) b[i] = (byte) v[i];
        return b;
    }

    @Test
    void detectsJpeg() {
        assertEquals(Optional.of("image/jpeg"), ImageTypeSniffer.detect(bytes(0xFF, 0xD8, 0xFF, 0xE0, 0)));
    }

    @Test
    void detectsPng() {
        assertEquals(Optional.of("image/png"),
                ImageTypeSniffer.detect(bytes(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0)));
    }

    @Test
    void detectsGif87aAnd89a() {
        assertEquals(Optional.of("image/gif"),
                ImageTypeSniffer.detect("GIF87a....".getBytes(StandardCharsets.US_ASCII)));
        assertEquals(Optional.of("image/gif"),
                ImageTypeSniffer.detect("GIF89a....".getBytes(StandardCharsets.US_ASCII)));
    }

    @Test
    void detectsWebp() {
        assertEquals(Optional.of("image/webp"),
                ImageTypeSniffer.detect("RIFF\0\0\0\0WEBPVP8 ".getBytes(StandardCharsets.ISO_8859_1)));
    }

    @Test
    void rejectsTextSvgTruncatedEmptyAndNull() {
        assertEquals(Optional.empty(), ImageTypeSniffer.detect("hello world".getBytes(StandardCharsets.UTF_8)));
        assertEquals(Optional.empty(),
                ImageTypeSniffer.detect("<svg xmlns=\"http://www.w3.org/2000/svg\"/>".getBytes(StandardCharsets.UTF_8)));
        assertEquals(Optional.empty(), ImageTypeSniffer.detect(bytes(0xFF, 0xD8)));
        assertEquals(Optional.empty(), ImageTypeSniffer.detect(bytes(0x89, 0x50, 0x4E)));
        assertEquals(Optional.empty(), ImageTypeSniffer.detect("RIFF\0\0\0\0WAVE".getBytes(StandardCharsets.ISO_8859_1)));
        assertEquals(Optional.empty(), ImageTypeSniffer.detect(new byte[0]));
        assertEquals(Optional.empty(), ImageTypeSniffer.detect(null));
    }
}
