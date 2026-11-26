# Mockups do carrossel "O que posso fazer pela sua empresa"

Cada arquivo `NN-nome.html` é a fonte de uma imagem do carrossel. Abra no navegador
para editar e conferir (canvas de 504 × 392 px, proporção 9:7).

| Arquivo | Slide | Imagem gerada |
|---|---|---|
| `01-sistema-painel.html` | Sistemas Web com Painel Administrativo | `imgs/carrossel-01-sistema-painel.webp` |
| `02-automacao-migracao.html` | Automação de Processos e Dados | `imgs/carrossel-02-automacao-migracao.webp` |
| `03-relatorios.html` | Relatórios e Dashboards Automatizados | `imgs/carrossel-03-relatorios.webp` |
| `04-integracoes.html` | Integrações e APIs | `imgs/carrossel-04-integracoes.webp` |

`base.css` guarda a janela do navegador, a paleta (azuis e cinzas do site) e a fonte Inter.

## Gerar as imagens de novo

Precisa do Node e do Google Chrome instalados.

```bash
cd mockups
npm install
npm run render          # gera as 4 imagens em ../imgs (1152 × 896, WebP)
npm run render -- 02    # gera só a que começa com "02"
```
