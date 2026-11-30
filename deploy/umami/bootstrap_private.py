"""Run on the authorized VPS. Creates only a NEW, private Umami Compose project.

Never imports app/Supabase credentials, touches existing containers or changes nginx.
The admin password must be chosen interactively by the owner before public exposure.
"""
from pathlib import Path
import json
import os
import secrets
import socket
import subprocess

ROOT=Path('/opt/ofensiva-umami')

def run(*args,**kwargs):
    return subprocess.run(args,check=True,text=True,**kwargs)

def bootstrap():
    if ROOT.exists():
        raise SystemExit('Existing Umami directory found. Stop and inspect; nothing overwritten.')
    if os.geteuid()!=0:
        raise SystemExit('Use the authorized root console.')
    before=run('docker','ps','--format','{{.Names}}',capture_output=True).stdout.splitlines()
    if any(name.startswith('ofensiva-umami-') for name in before):
        raise SystemExit('An Umami container already exists. Inspect before continuing.')
    with socket.socket() as probe:
        probe.bind(('127.0.0.1',3030))
    images=[]
    for image in ('ghcr.io/umami-software/umami:3.5.0','postgres:15-alpine'):
        run('docker','pull',image)
        digest=run('docker','image','inspect',image,'--format','{{index .RepoDigests 0}}',capture_output=True).stdout.strip()
        if '@sha256:' not in digest:raise SystemExit('No immutable digest returned; aborting.')
        images.append(digest)
    ROOT.mkdir(mode=0o700)
    env={'UMAMI_IMAGE':images[0],'POSTGRES_IMAGE':images[1],
         'POSTGRES_PASSWORD':secrets.token_hex(32),'APP_SECRET':secrets.token_hex(32),
         'TWO_FACTOR_ENCRYPTION_KEY':secrets.token_hex(32)}
    (ROOT/'.env').write_text('\n'.join(k+'='+v for k,v in env.items())+'\n')
    (ROOT/'.env').chmod(0o600)
    compose='''name: ofensiva_umami
services:
  app:
    image: ${UMAMI_IMAGE}
    container_name: ofensiva-umami-app
    init: true
    restart: unless-stopped
    ports: ["127.0.0.1:3030:3000"]
    environment:
      HOSTNAME: 0.0.0.0
      DATABASE_URL: postgresql://umami:${POSTGRES_PASSWORD}@db:5432/umami
      APP_SECRET: ${APP_SECRET}
      TWO_FACTOR_ENCRYPTION_KEY: ${TWO_FACTOR_ENCRYPTION_KEY}
      DISABLE_TELEMETRY: "1"
      DISABLE_UPDATES: "1"
    depends_on:
      db: {condition: service_healthy}
    mem_limit: 1024m
    cpus: 1.0
    security_opt: ["no-new-privileges:true"]
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/api/heartbeat').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 15s
      timeout: 8s
      retries: 12
      start_period: 90s
    logging:
      driver: json-file
      options: {max-size: "10m", max-file: "3"}
  db:
    image: ${POSTGRES_IMAGE}
    container_name: ofensiva-umami-db
    restart: unless-stopped
    environment:
      POSTGRES_DB: umami
      POSTGRES_USER: umami
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes: ["database:/var/lib/postgresql/data"]
    mem_limit: 512m
    cpus: 0.5
    security_opt: ["no-new-privileges:true"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U umami -d umami"]
      interval: 5s
      timeout: 5s
      retries: 12
    logging:
      driver: json-file
      options: {max-size: "10m", max-file: "3"}
volumes:
  database:
'''
    (ROOT/'compose.yaml').write_text(compose)
    (ROOT/'installation.json').write_text(json.dumps({'previous_containers':before,'images':images,
        'published_address':'127.0.0.1:3030','public_exposure':False,'supabase_used':False},indent=2))
    run('docker','compose','--project-directory',str(ROOT),'config','--quiet')
    run('docker','compose','--project-directory',str(ROOT),'up','-d','--wait','--wait-timeout','240')
    after=run('docker','ps','--format','{{.Names}}',capture_output=True).stdout.splitlines()
    if not set(before)<=set(after):raise SystemExit('Check existing services: a previous container is missing.')
    print('Private Umami started on 127.0.0.1:3030. Existing containers remain running.')
    print('Do not publish nginx or DNS before the owner sets the admin password.')

if __name__=='__main__':bootstrap()
