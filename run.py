import os
from combomaker import create_app

if __name__ == '__main__':
    app = create_app()
    debug_enabled = os.environ.get('FLASK_DEBUG', '').lower() in ('1', 'true', 'yes')
    app.run(debug=debug_enabled)
