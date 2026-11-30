from umami_integration import public_config

SITE='bcff0154-82e6-4570-bdb8-87b369e8e760'
VALID={'UMAMI_ENABLED':'true','UMAMI_SCRIPT_URL':'https://umami.ofensivacriativa.com/script.js','UMAMI_WEBSITE_ID':SITE}

def test_disabled_by_default():
    assert public_config({})=={'enabled':False,'status':'not_configured'}

def test_valid_config_never_returns_tokens_or_credentials():
    result=public_config({**VALID,'UMAMI_API_KEY':'never-expose'})
    assert result['enabled'] is True
    assert 'never-expose' not in str(result)
    assert result['domains']==['app.ofensivacriativa.com','meta-ads-unmc.vercel.app']

def test_reject_external_hosts_and_secret_bearing_urls():
    for url in ['http://umami.ofensivacriativa.com/script.js','https://evil.example/script.js',
                'https://user:password@umami.ofensivacriativa.com/script.js',
                'https://umami.ofensivacriativa.com/script.js?token=secret',
                'https://umami.ofensivacriativa.com:444/script.js']:
        assert public_config({**VALID,'UMAMI_SCRIPT_URL':url})['enabled'] is False

def test_reject_invalid_site_identifier():
    assert public_config({**VALID,'UMAMI_WEBSITE_ID':'not-a-site'})['enabled'] is False

def test_real_configuration_endpoint_requires_authentication(monkeypatch,tmp_path):
    import app_core
    from fastapi.testclient import TestClient
    monkeypatch.setenv('META_ADS_DATA_DIR',str(tmp_path))
    monkeypatch.setenv('NVIDIA_API_KEY','test-no-provider-calls')
    monkeypatch.setattr(app_core,'_sb_target',lambda:(None,None))
    for key,value in VALID.items():monkeypatch.setenv(key,value)
    client=TestClient(app_core.create_app())
    assert client.get('/api/analytics/config').status_code==401
    client.cookies.set(app_core._AUTH_COOKIE,app_core._make_session('analytics-owner@example.test'))
    response=client.get('/api/analytics/config')
    assert response.status_code==200 and response.json()['enabled'] is True
