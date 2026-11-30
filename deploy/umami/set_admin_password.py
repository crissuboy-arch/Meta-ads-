"""Owner-operated first setup, through the existing authenticated VPS console.

The owner enters the password privately. Nothing is put in shell arguments,
history, screenshots or files. Only the dedicated Umami database is changed.
"""
import getpass
import bcrypt
import subprocess

def main():
    password=getpass.getpass('Crie sua senha de administrador do Umami (minimo 16 caracteres): ')
    if len(password)<16:raise SystemExit('Use pelo menos 16 caracteres.')
    if len(password.encode('utf-8'))>72:raise SystemExit('Use no maximo 72 bytes UTF-8.')
    if password!=getpass.getpass('Repita a senha: '):raise SystemExit('As senhas nao conferem.')
    hashed=bcrypt.hashpw(password.encode('utf-8'),bcrypt.gensalt(rounds=12)).decode('ascii')
    if not hashed.startswith(('$2a$','$2b$')) or len(hashed)!=60:raise SystemExit('Falha ao preparar a senha.')
    sql='UPDATE "user" SET password=\''+hashed+'\', updated_at=NOW() WHERE username=\'admin\';'
    result=subprocess.run(['docker','exec','-i','ofensiva-umami-db','psql','-U','umami','-d','umami','-v','ON_ERROR_STOP=1'],input=sql,text=True,capture_output=True,check=True)
    if 'UPDATE 1' not in result.stdout:raise SystemExit('Usuario administrador nao confirmado; pare e confira.')
    print('Senha definida para o usuario admin. A senha nao foi exibida nem salva em arquivo.')
    print('Informe no chat que terminou para prosseguirmos com HTTPS e dominio.')

if __name__=='__main__':main()
