"""Converte as fotos de fotos-originais/ para WebP leves em images/.

Uso (na pasta do site):
    pip install pillow pillow-heif
    python ferramentas/otimizar-fotos.py

- Aceita .jpg, .jpeg, .png e, com pillow-heif instalado, .heic/.heif (padrão do iPhone).
- Corrige a rotação das fotos do celular (EXIF).
- Reduz para no máximo 900 px de largura (qualidade 78).
- No fim, imprime as linhas prontas para colar no álbum do js/conteudo.js.
"""
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageCms, ImageOps

try:
    from pillow_heif import register_heif_opener

    register_heif_opener()
    SUPORTA_HEIC = True
except ImportError:
    SUPORTA_HEIC = False

PASTA_SITE = Path(__file__).resolve().parent.parent
ENTRADA = PASTA_SITE / "fotos-originais"
SAIDA = PASTA_SITE / "images"
LARGURA_MAXIMA = 900
EXTENSOES = {".jpg", ".jpeg", ".png"}
EXTENSOES_HEIC = {".heic", ".heif"}


def para_srgb(imagem):
    """Converte as cores do iPhone (Display P3) para sRGB; sem isso, a foto sai desbotada."""
    perfil = imagem.info.get("icc_profile")
    imagem = imagem.convert("RGB")
    if perfil:
        try:
            origem = ImageCms.ImageCmsProfile(BytesIO(perfil))
            imagem = ImageCms.profileToProfile(imagem, origem, ImageCms.createProfile("sRGB"))
        except (ImageCms.PyCMSError, OSError):
            pass  # perfil inválido: segue com as cores como estão
    return imagem


def main():
    if not ENTRADA.is_dir():
        ENTRADA.mkdir()
        print(f"Criei a pasta {ENTRADA}. Coloque as fotos nela e rode de novo.")
        return

    aceitas = EXTENSOES | (EXTENSOES_HEIC if SUPORTA_HEIC else set())
    arquivos = sorted(p for p in ENTRADA.iterdir() if p.is_file())
    fotos = [p for p in arquivos if p.suffix.lower() in aceitas]

    ignoradas = [p for p in arquivos if p.suffix.lower() not in aceitas]
    heic_sem_suporte = [p for p in ignoradas if p.suffix.lower() in EXTENSOES_HEIC]
    if heic_sem_suporte:
        print(f"{len(heic_sem_suporte)} foto(s) .HEIC do iPhone ignorada(s). Para convertê-las, rode:")
        print("    pip install pillow-heif\n")
    outras = [p.name for p in ignoradas if p not in heic_sem_suporte]
    if outras:
        print(f"Ignorados (formato não suportado): {', '.join(outras)}\n")

    if not fotos:
        print(f"Nenhuma foto para converter em {ENTRADA}.")
        return

    SAIDA.mkdir(exist_ok=True)
    nomes_usados = set()
    linhas = []
    for foto in fotos:
        # foto.jpg e foto.png virariam o mesmo foto.webp: o segundo ganha a extensão no nome
        nome = foto.stem
        if nome.lower() in nomes_usados:
            nome = f"{foto.stem}-{foto.suffix.lstrip('.').lower()}"
        nomes_usados.add(nome.lower())

        try:
            imagem = para_srgb(ImageOps.exif_transpose(Image.open(foto)))
        except OSError as erro:
            print(f"{foto.name}: não consegui abrir ({erro})")
            continue
        imagem.thumbnail((LARGURA_MAXIMA, LARGURA_MAXIMA * 3))
        destino = SAIDA / f"{nome}.webp"
        imagem.save(destino, "WEBP", quality=78, method=6)
        antes = foto.stat().st_size // 1024
        depois = destino.stat().st_size // 1024
        print(f"{foto.name}: {antes} KB -> {destino.name}: {depois} KB")
        linhas.append(f"        {{ foto: 'images/{destino.name}', legenda: '' }},")

    print("\nCole no album do js/conteudo.js:\n")
    print("\n".join(linhas))


if __name__ == "__main__":
    main()
