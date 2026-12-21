# Resenha Fute

Jogo de gerenciamento de futebol no navegador: elencos reais, Brasileirão Séries A a D, estaduais, copas, continentais, seleções e modo online com os amigos na mesma sala.

- `index.html`: o jogo completo, num arquivo só. É o que o site publica.
- `fonte/`: os arquivos de origem. Depois de mudar algo, rode `python3 fonte/build.py` para gerar o `index.html` de novo.
- O modo online usa um servidor Supabase (endereço e chave pública em `fonte/online.js`).
