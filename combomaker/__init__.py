import os
from flask import Flask, send_from_directory, render_template, request
from . import home

SITE_URL = os.environ.get('SITE_URL', 'https://combomaker-ecru.vercel.app').rstrip('/')

CSP_DIRECTIVES = [
    "default-src 'self'",
    "script-src 'self' https://cdnjs.cloudflare.com",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
]

PERMISSIONS_POLICY = (
    "camera=(), microphone=(), geolocation=(), payment=(), "
    "usb=(), magnetometer=(), gyroscope=(), accelerometer=()"
)


def _is_https_request():
    return (
        request.is_secure
        or request.headers.get('X-Forwarded-Proto', '').lower() == 'https'
        or bool(os.environ.get('VERCEL'))
    )


def create_app():
    app = Flask(__name__, static_folder='static')
    app.config.update(
        SESSION_COOKIE_SECURE=True,
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE='Lax',
    )
    app.register_blueprint(home.bp)

    @app.after_request
    def add_security_headers(response):
        is_https = _is_https_request()
        csp_parts = list(CSP_DIRECTIVES)
        if is_https:
            csp_parts.append("upgrade-insecure-requests")

        response.headers.setdefault('Content-Security-Policy', '; '.join(csp_parts))
        if is_https:
            response.headers.setdefault(
                'Strict-Transport-Security',
                'max-age=63072000; includeSubDomains; preload',
            )
        response.headers.setdefault('X-Content-Type-Options', 'nosniff')
        response.headers.setdefault('X-Frame-Options', 'DENY')
        response.headers.setdefault('X-XSS-Protection', '0')
        response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
        response.headers.setdefault('Permissions-Policy', PERMISSIONS_POLICY)
        response.headers.setdefault('Cross-Origin-Opener-Policy', 'same-origin')
        response.headers.setdefault('Cross-Origin-Resource-Policy', 'same-origin')
        response.headers.setdefault('Cross-Origin-Embedder-Policy', 'credentialless')
        return response

    @app.context_processor
    def inject_seo_globals():
        return {
            'site_url': SITE_URL,
            'google_site_verification': os.environ.get('GOOGLE_SITE_VERIFICATION', ''),
        }

    @app.errorhandler(404)
    def page_not_found(e):
        return render_template('404.html'), 404

    @app.route('/favicon.ico')
    def favicon():
        return send_from_directory(
            os.path.join(app.root_path, 'static'),
            'favicon.ico',
            mimetype='image/vnd.microsoft.icon',
        )

    @app.route('/favicon.svg')
    def favicon_svg():
        return send_from_directory(
            os.path.join(app.root_path, 'static'),
            'favicon.svg',
            mimetype='image/svg+xml',
        )

    return app
