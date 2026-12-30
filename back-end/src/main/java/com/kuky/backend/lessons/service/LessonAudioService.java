package com.kuky.backend.lessons.service;

import com.kuky.backend.lessons.dto.LessonAudioPageResponse;
import com.kuky.backend.lessons.dto.LessonAudioResponse;
import com.kuky.backend.lessons.exception.InvalidLessonAudioException;
import com.kuky.backend.lessons.exception.InvalidLessonAudioNameException;
import com.kuky.backend.lessons.exception.LessonAudioInUseException;
import com.kuky.backend.lessons.exception.LessonAudioNotFoundException;
import com.kuky.backend.lessons.model.LessonAudio;
import com.kuky.backend.lessons.model.LessonAudioFile;
import com.kuky.backend.lessons.repository.LessonAudioRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * The shared audio library (spec 081). Bytes are stored in the database; the type is detected from the
 * file's content (never its name or declared Content-Type), so only MP3/AAC/M4A/OGG/WAV get in.
 */
@Service
@Transactional
public class LessonAudioService {

    public static final int PAGE_SIZE = 24;
    static final int MAX_BYTES = 10 * 1024 * 1024;
    static final int MAX_NAME_LENGTH = 100;
    static final int MAX_DURATION_MS = 60 * 60 * 1000;
    private static final int USAGES_SHOWN = 5;

    private final LessonAudioRepository audio;

    public LessonAudioService(LessonAudioRepository audio) {
        this.audio = audio;
    }

    @Transactional(readOnly = true)
    public LessonAudioPageResponse list(String rawPage) {
        long total = audio.count();
        int lastPage = (int) Math.max(1, (total + PAGE_SIZE - 1) / PAGE_SIZE);
        int page = Math.min(Math.max(parse(rawPage), 1), lastPage);
        List<LessonAudioResponse> items = audio.findPage(PAGE_SIZE, (page - 1) * PAGE_SIZE)
                .stream().map(LessonAudioService::toResponse).toList();
        return new LessonAudioPageResponse(items, page, PAGE_SIZE, total);
    }

    public LessonAudioResponse upload(MultipartFile file, String rawDurationMs) {
        Validated v = validate(file);
        return toResponse(audio.insert(defaultName(v.fileName), v.fileName, v.contentType, v.data.length,
                duration(rawDurationMs), v.data));
    }

    public LessonAudioResponse replaceFile(UUID id, MultipartFile file, String rawDurationMs) {
        audio.findById(id).orElseThrow(LessonAudioNotFoundException::new);
        Validated v = validate(file);
        return toResponse(audio.replaceFile(id, v.fileName, v.contentType, v.data.length,
                        duration(rawDurationMs), v.data)
                .orElseThrow(LessonAudioNotFoundException::new));
    }

    public LessonAudioResponse rename(UUID id, String rawName) {
        String name = clean(rawName);
        if (name.isEmpty() || name.length() > MAX_NAME_LENGTH) {
            throw new InvalidLessonAudioNameException();
        }
        return toResponse(audio.rename(id, name).orElseThrow(LessonAudioNotFoundException::new));
    }

    public void delete(UUID id) {
        audio.findById(id).orElseThrow(LessonAudioNotFoundException::new);
        audio.lockForDelete(id); // chats have no foreign key: wait for one being saved, then look
        List<String> usages = audio.findUsages(id, USAGES_SHOWN);
        if (!usages.isEmpty()) {
            throw new LessonAudioInUseException(usages);
        }
        try {
            audio.deleteById(id);
        } catch (DataIntegrityViolationException e) {
            // A block started using it between the check and the delete.
            throw new LessonAudioInUseException(audio.findUsages(id, USAGES_SHOWN));
        }
    }

    @Transactional(readOnly = true)
    public LessonAudioFile getFile(UUID id) {
        return audio.findFile(id).orElseThrow(LessonAudioNotFoundException::new);
    }

    @Transactional(readOnly = true)
    public Optional<Integer> findVersion(UUID id) {
        return audio.findVersion(id);
    }

    private record Validated(byte[] data, String contentType, String fileName) {}

    private static Validated validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new InvalidLessonAudioException("No se ha recibido ningún audio.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw tooLarge();
        }
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw new InvalidLessonAudioException("No se pudo leer el audio.");
        }
        if (data.length == 0) {
            throw new InvalidLessonAudioException("No se ha recibido ningún audio.");
        }
        if (data.length > MAX_BYTES) {
            throw tooLarge();
        }
        String type = AudioTypeSniffer.detect(data).orElseThrow(() ->
                new InvalidLessonAudioException("Formato no permitido. Usa MP3, M4A, OGG o WAV."));
        return new Validated(data, type, LessonImageService.sanitizeName(file.getOriginalFilename(), "audio"));
    }

    private static InvalidLessonAudioException tooLarge() {
        return new InvalidLessonAudioException("El audio supera el tamaño máximo de 10 MB.");
    }

    /** The file name without its last extension, cut to 100 characters ("audio" when nothing is left). */
    static String defaultName(String fileName) {
        int dot = fileName.lastIndexOf('.');
        String base = clean(dot > 0 ? fileName.substring(0, dot) : fileName);
        if (base.isEmpty()) base = "audio";
        return base.length() > MAX_NAME_LENGTH ? base.substring(0, MAX_NAME_LENGTH).trim() : base;
    }

    /** Control characters removed, then trimmed. */
    static String clean(String raw) {
        if (raw == null) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (!Character.isISOControl(c)) sb.append(c);
        }
        return sb.toString().trim();
    }

    /** Browser-measured, display only: kept when 1 ms … 1 hour, otherwise unknown. */
    static Integer duration(String raw) {
        if (raw == null) return null;
        try {
            long ms = Math.round(Double.parseDouble(raw.trim()));
            return ms >= 1 && ms <= MAX_DURATION_MS ? (int) ms : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static int parse(String raw) {
        try {
            return raw == null ? 1 : Integer.parseInt(raw.trim());
        } catch (NumberFormatException e) {
            return 1;
        }
    }

    private static LessonAudioResponse toResponse(LessonAudio a) {
        return new LessonAudioResponse(a.id(), a.name(), a.fileName(), a.contentType(), a.byteSize(),
                a.durationMs(), a.version(), a.usageCount(), a.createdAt(), a.updatedAt());
    }
}
