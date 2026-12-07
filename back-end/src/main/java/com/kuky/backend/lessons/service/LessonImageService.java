package com.kuky.backend.lessons.service;

import com.kuky.backend.lessons.dto.LessonImagePageResponse;
import com.kuky.backend.lessons.dto.LessonImageResponse;
import com.kuky.backend.lessons.exception.InvalidLessonImageException;
import com.kuky.backend.lessons.exception.LessonImageInUseException;
import com.kuky.backend.lessons.exception.LessonImageNotFoundException;
import com.kuky.backend.lessons.model.LessonImage;
import com.kuky.backend.lessons.model.LessonImageFile;
import com.kuky.backend.lessons.repository.LessonImageRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

/**
 * The shared image library. Bytes are stored in the database; the type is detected from the
 * file's content (never its name or declared Content-Type), so only JPEG/PNG/GIF/WebP get in.
 */
@Service
@Transactional
public class LessonImageService {

    public static final int PAGE_SIZE = 24;
    static final int MAX_BYTES = 5 * 1024 * 1024;
    private static final int USAGES_SHOWN = 5;

    private final LessonImageRepository images;

    public LessonImageService(LessonImageRepository images) {
        this.images = images;
    }

    @Transactional(readOnly = true)
    public LessonImagePageResponse list(String rawPage) {
        long total = images.count();
        int lastPage = (int) Math.max(1, (total + PAGE_SIZE - 1) / PAGE_SIZE);
        int page = Math.min(Math.max(parse(rawPage), 1), lastPage);
        List<LessonImageResponse> items = images.findPage(PAGE_SIZE, (page - 1) * PAGE_SIZE)
                .stream().map(LessonImageService::toResponse).toList();
        return new LessonImagePageResponse(items, page, PAGE_SIZE, total);
    }

    public LessonImageResponse upload(MultipartFile file) {
        Validated v = validate(file);
        return toResponse(images.insert(v.fileName, v.contentType, v.data.length, v.data));
    }

    public LessonImageResponse replaceFile(UUID id, MultipartFile file) {
        Validated v = validate(file);
        return toResponse(images.replaceFile(id, v.fileName, v.contentType, v.data.length, v.data)
                .orElseThrow(LessonImageNotFoundException::new));
    }

    public void delete(UUID id) {
        images.findById(id).orElseThrow(LessonImageNotFoundException::new);
        List<String> usages = images.findUsages(id, USAGES_SHOWN);
        if (!usages.isEmpty()) {
            throw new LessonImageInUseException(usages);
        }
        try {
            images.deleteById(id);
        } catch (DataIntegrityViolationException e) {
            // A block started using it between the check and the delete.
            throw new LessonImageInUseException(images.findUsages(id, USAGES_SHOWN));
        }
    }

    @Transactional(readOnly = true)
    public LessonImageFile getFile(UUID id) {
        return images.findFile(id).orElseThrow(LessonImageNotFoundException::new);
    }

    private record Validated(byte[] data, String contentType, String fileName) {}

    private static Validated validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new InvalidLessonImageException("No se ha recibido ninguna imagen.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw tooLarge();
        }
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw new InvalidLessonImageException("No se pudo leer la imagen.");
        }
        if (data.length == 0) {
            throw new InvalidLessonImageException("No se ha recibido ninguna imagen.");
        }
        if (data.length > MAX_BYTES) {
            throw tooLarge();
        }
        String type = ImageTypeSniffer.detect(data).orElseThrow(() ->
                new InvalidLessonImageException("Formato no permitido. Usa JPG, PNG, WEBP o GIF."));
        return new Validated(data, type, sanitizeName(file.getOriginalFilename()));
    }

    private static InvalidLessonImageException tooLarge() {
        return new InvalidLessonImageException("La imagen supera el tamaño máximo de 5 MB.");
    }

    static String sanitizeName(String original) {
        return sanitizeName(original, "imagen");
    }

    /** The uploaded file name without any path or control characters, ≤ 255; {@code fallback} when empty. */
    static String sanitizeName(String original, String fallback) {
        String name = original == null ? "" : original;
        name = name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < name.length(); i++) {
            char c = name.charAt(i);
            if (!Character.isISOControl(c)) sb.append(c);
        }
        String clean = sb.toString().trim();
        if (clean.isEmpty()) clean = fallback;
        return clean.length() > 255 ? clean.substring(0, 255) : clean;
    }

    private static int parse(String raw) {
        try {
            return raw == null ? 1 : Integer.parseInt(raw.trim());
        } catch (NumberFormatException e) {
            return 1;
        }
    }

    private static LessonImageResponse toResponse(LessonImage i) {
        return new LessonImageResponse(i.id(), i.fileName(), i.contentType(), i.byteSize(),
                i.version(), i.usageCount(), i.createdAt(), i.updatedAt());
    }
}
