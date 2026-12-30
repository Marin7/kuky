package com.kuky.backend.lessons;

import com.kuky.backend.lessons.service.AudioTypeSniffer;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AudioTypeSnifferTest {

    private static byte[] ascii(String s) {
        return s.getBytes(StandardCharsets.ISO_8859_1);
    }

    private static Optional<String> detect(byte[] d) {
        return AudioTypeSniffer.detect(d);
    }

    @Test
    void detectsMp3WithId3Tag() {
        assertEquals(Optional.of("audio/mpeg"), detect(ascii("ID3\u0004\0\0\0\0\0\0")));
    }

    @Test
    void detectsBareMp3Frames() {
        assertEquals(Optional.of("audio/mpeg"), detect(new byte[]{(byte) 0xFF, (byte) 0xFB, (byte) 0x90, 0x64}));
        assertEquals(Optional.of("audio/mpeg"), detect(new byte[]{(byte) 0xFF, (byte) 0xF3, 0x48, 0x00}));
    }

    @Test
    void detectsAdtsAac() {
        assertEquals(Optional.of("audio/aac"), detect(new byte[]{(byte) 0xFF, (byte) 0xF1, 0x50, (byte) 0x80}));
        assertEquals(Optional.of("audio/aac"), detect(new byte[]{(byte) 0xFF, (byte) 0xF9, 0x50, (byte) 0x80}));
    }

    @Test
    void detectsMp4AudioByBrand() {
        for (String brand : new String[]{"M4A ", "M4B ", "mp42", "isom", "iso2", "mp41", "dash"}) {
            assertEquals(Optional.of("audio/mp4"), detect(ascii("\0\0\0 ftyp" + brand + "\0\0\0\0")), brand);
        }
    }

    /** A 3GP file whose tracks have these sample formats, described after the sound data as phones do. */
    private static byte[] threeGp(String brand, String... formats) {
        StringBuilder s = new StringBuilder("\0\0\0\u0018ftyp" + brand + "\0\0\0\0isom3gp4\0\0\0\u0010mdat12345678");
        for (String format : formats) {
            s.append("\0\0\0 stsd\0\0\0\0\0\0\0\u0001\0\0\0\u0010").append(format).append("\0\0\0\0");
        }
        return ascii(s.toString());
    }

    @Test
    void detectsPhoneRecordingsWithAacInA3gpFile() {
        for (String brand : new String[]{"3gp4", "3gp5", "3gp6"}) {
            assertEquals(Optional.of("audio/mp4"), detect(threeGp(brand, "mp4a")), brand);
        }
    }

    @Test
    void rejects3gpFilesThatAreNotOnlyAac() {
        assertTrue(detect(threeGp("3gp4", "samr")).isEmpty(), "AMR speech");
        assertTrue(detect(threeGp("3gp4", "avc1", "mp4a")).isEmpty(), "video with sound");
        assertTrue(detect(threeGp("3gp4", "mp4a", "avc1")).isEmpty(), "sound with video");
        assertTrue(detect(threeGp("3gp4")).isEmpty(), "no track");
        assertTrue(detect(ascii("\0\0\0 ftyp3gp4mp4a")).isEmpty(), "format name outside a track");
        assertTrue(detect(ascii("\0\0\0 ftyp3gp4\0\0\0\0stsd\0\0")).isEmpty(), "cut short");
    }

    @Test
    void detectsOggAndWav() {
        assertEquals(Optional.of("audio/ogg"), detect(ascii("OggS\0\u0002\0\0")));
        assertEquals(Optional.of("audio/wav"), detect(ascii("RIFF$\0\0\0WAVEfmt ")));
    }

    @Test
    void rejectsEverythingElse() {
        byte[][] others = {
                {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0},                  // JPEG
                {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A},            // PNG
                ascii("RIFF\0\0\0\0WEBPVP8 "),                                      // WebP
                ascii("<svg xmlns=\"http://www.w3.org/2000/svg\"/>"),
                ascii("<html><body></body></html>"),
                ascii("\0\0\0 ftypqt  \0\0\0\0"),                              // unknown MP4 brand
                {(byte) 0xFF, (byte) 0xE1, 0x00, 0x00},                              // reserved layer, not ADTS
                new byte[0],
                {(byte) 0xFF, (byte) 0xFB},
        };
        for (byte[] d : others) {
            assertTrue(detect(d).isEmpty());
        }
        assertTrue(detect(null).isEmpty());
    }
}
