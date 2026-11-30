"""Optional first-party Umami configuration. No account, prompt or credential telemetry."""
import os
import uuid
from urllib.parse import urlsplit

DOMAINS=('app.ofensivacriativa.com','meta-ads-unmc.vercel.app')
HOST='umami.ofensivacriativa.com'


def public_config(environ=None):
    env=os.environ if environ is None else environ
    disabled={'enabled':False,'status':'not_configured'}
    if str(env.get('UMAMI_ENABLED','')).lower() not in ('true','1'):
        return disabled
    script=str(env.get('UMAMI_SCRIPT_URL','')).strip()
    try:
        site=str(uuid.UUID(str(env.get('UMAMI_WEBSITE_ID','')).strip()))
        url=urlsplit(script)
        if (url.scheme!='https' or url.hostname!=HOST or url.port not in (None,443)
                or url.path!='/script.js' or url.username or url.password or url.query or url.fragment):
            return disabled
    except (ValueError,TypeError):
        return disabled
    return {'enabled':True,'status':'configured','script_url':script,'website_id':site,
            'domains':list(DOMAINS),'dashboard_url':'https://'+HOST,
            'collection':'manual pageviews; no prompts, identities, credentials or payment events'}


def register(app):
    @app.get('/api/analytics/config')
    def analytics_config():
        return public_config()
