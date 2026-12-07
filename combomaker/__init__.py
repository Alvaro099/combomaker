from flask import Flask, send_from_directory, render_template
from . import home
import os

SITE_URL = os.environ.get('SITE_URL', 'https://combomaker-ecru.vercel.app').rstrip('/')


def create_app():
    app = Flask(__name__, static_folder='static')
    app.register_blueprint(home.bp)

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