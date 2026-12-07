package com.kuky.backend.config;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Client address for rate limiting.
 *
 * <p>Never reads {@code X-Forwarded-For} itself: a client can put anything in that header.
 * With {@code server.forward-headers-strategy: native} Tomcat's {@code RemoteIpValve} has
 * already replaced {@link HttpServletRequest#getRemoteAddr()} with the address reported by a
 * trusted internal proxy (see {@code server.tomcat.remoteip.internal-proxies}).
 */
public final class ClientIp {

    private ClientIp() {
    }

    public static String of(HttpServletRequest request) {
        return request.getRemoteAddr();
    }
}
