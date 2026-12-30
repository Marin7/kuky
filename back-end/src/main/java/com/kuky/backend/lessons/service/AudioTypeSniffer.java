package com.kuky.backend.lessons.service;

import java.util.Optional;
import java.util.Set;

/**
 * Detects the real audio type from the file's bytes (spec 081). The client's file name and
 * Content-Type are never trusted; anything that is not MP3, AAC (ADTS), M4A/MP4 audio, Ogg or WAV is
 * empty, so nothing else (HTML, SVG, images…) can ever be served from the audio URL.
 *
 * <p>Phone recorders often save an ordinary {@code .m4a} with a 3GP brand. Those count as M4A only when
 * every track is AAC: 3GP also holds AMR speech and video, which browsers cannot play as audio.
 */
public final class AudioTypeSniffer {

    private static final Set<String> MP4_BRANDS = Set.of("M4A ", "M4B ", "mp42", "isom", "iso2", "mp41", "dash");

    private AudioTypeSniffer() {}

    public static Optional<String> detect(byte[] d) {
        if (d == null || d.length < 4) return Optional.empty();
        if (ascii(d, 0, "ID3")) {
            return Optional.of("audio/mpeg");
        }
        if ((d[0] & 0xFF) == 0xFF && (d[1] & 0xE0) == 0xE0) {
            // Frame sync: MPEG audio frames have non-zero layer bits; ADTS (AAC) has layer 00.
            if ((d[1] & 0x06) != 0) {
                return Optional.of("audio/mpeg");
            }
            if ((d[1] & 0xF6) == 0xF0) {
                return Optional.of("audio/aac");
            }
            return Optional.empty();
        }
        if (d.length >= 12 && ascii(d, 4, "ftyp") && MP4_BRANDS.contains(text(d, 8, 4))) {
            return Optional.of("audio/mp4");
        }
        if (ascii(d, 4, "ftyp3gp") && hasOnlyAacTracks(d)) {
            return Optional.of("audio/mp4");
        }
        if (ascii(d, 0, "OggS")) {
            return Optional.of("audio/ogg");
        }
        if (d.length >= 12 && ascii(d, 0, "RIFF") && ascii(d, 8, "WAVE")) {
            return Optional.of("audio/wav");
        }
        return Optional.empty();
    }

    /**
     * Reads the format of each track's first sample entry: it follows the {@code stsd} box name, 4 bytes of
     * version and flags, 4 of entry count and 4 of entry size. Recorders put these boxes at the end of the file.
     */
    private static boolean hasOnlyAacTracks(byte[] d) {
        boolean found = false;
        for (int i = 12; i + 20 <= d.length; i++) {
            if (!ascii(d, i, "stsd")) continue;
            if (!ascii(d, i + 16, "mp4a")) return false;
            found = true;
        }
        return found;
    }

    private static boolean ascii(byte[] d, int off, String s) {
        if (d.length < off + s.length()) return false;
        for (int i = 0; i < s.length(); i++) {
            if (d[off + i] != (byte) s.charAt(i)) return false;
        }
        return true;
    }

    private static String text(byte[] d, int off, int len) {
        StringBuilder sb = new StringBuilder(len);
        for (int i = off; i < off + len; i++) sb.append((char) (d[i] & 0xFF));
        return sb.toString();
    }
}
