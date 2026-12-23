#!/usr/bin/env python3
"""Génère _headers (Cloudflare Pages) avec une CSP stricte : empreintes SHA-256
des scripts et styles inline. À relancer après toute modification d'un bloc
<script>, <style> ou d'un attribut style : python3 tools/gen-headers.py"""
import base64, glob, hashlib, re, sys

def h(s):
    return "'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"

scripts, styles, attrs = set(), set(), set()
for f in sorted(glob.glob("*.html")):
    t = open(f, encoding="utf-8").read()
    for m in re.finditer(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", t, re.S):
        scripts.add(h(m.group(1)))
    for m in re.finditer(r"<style[^>]*>(.*?)</style>", t, re.S):
        styles.add(h(m.group(1)))
    for m in re.finditer(r'\sstyle="([^"]*)"', t):
        attrs.add(h(m.group(1)))

SERVEUR = "https://philippe-serveur.tail6a5d37.ts.net:8443"
csp = "; ".join([
    "default-src 'none'",
    "script-src 'self' " + " ".join(sorted(scripts)),
    "style-src 'self' " + " ".join(sorted(styles)),
    "style-src-attr 'unsafe-hashes' " + " ".join(sorted(attrs)),
    "img-src 'self' data: https://web.r-e-f.org https://ref-51.fr https://f8kho.fr",
    f"connect-src 'self' {SERVEUR}",
    "form-action 'self' https://clublog.org",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
])
out = f"""# Généré par tools/gen-headers.py : ne pas modifier à la main.
/*
  Content-Security-Policy: {csp}
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin

/contact-test.html
  X-Robots-Tag: noindex
"""
open("_headers", "w", encoding="utf-8").write(out)
print(f"scripts={len(scripts)} styles={len(styles)} attrs={len(attrs)}")
