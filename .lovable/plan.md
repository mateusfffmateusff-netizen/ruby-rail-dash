# Novo personagem de 15.000 moedas: ECLIPSE

## Sobre a imagem enviada
A imagem mostra o Satoru Gojo, personagem protegido de Jujutsu Kaisen. Ele não será reproduzido, nem com outro nome ou com pequenas trocas. No lugar entra um personagem original e exclusivo do Neon Rails, que aproveita só o clima que você pediu: escuro, com detalhes roxos, e com cara de personagem raro.

## Como será o ECLIPSE
- Feiticeiro encapuzado: capuz e manto curto roxo-escuro, aberto atrás para balançar na corrida.
- Máscara dourada lisa cobrindo o rosto, com dois cortes luminosos azuis no lugar dos olhos.
- Runas roxas brilhando no peito, nas costas e nas mangas.
- Luvas com brilho azul e um anel de energia flutuando atrás da cabeça.
- Calça preta e botas escuras com sola roxa luminosa.
- Modelo 3D completo (frente, costas e laterais), na mesma altura e proporção dos outros personagens.

Nome e detalhes podem mudar: se preferir outro dos estilos sugeridos antes, ou um desenho seu, basta recusar o plano e dizer qual.

## O que você vai ver
1. ECLIPSE aparece na loja como o sétimo personagem, o mais caro, por 15.000 moedas.
2. Botão Comprar (ou "Faltam X moedas" enquanto não tiver o suficiente).
3. Depois de comprar, botão Equipar; a compra fica salva na conta para sempre.
4. Equipado, ele é o personagem da partida, com as mesmas animações de corrida, pulo, deslize e derrota.
5. Textos da loja passam de "Seis personagens" para "Sete personagens".

Nada muda nas regras do jogo, nos mapas nem nos outros seis personagens.

## Passos
1. Cadastrar o personagem na lista da loja (ECLIPSE, 15.000 moedas, última posição).
2. Adicionar a definição dele (cores, descrição curta) junto dos outros personagens.
3. Montar as peças 3D próprias dele sobre o mesmo esqueleto animado que todos usam.
4. Ajustar o texto da loja para sete personagens e atualizar a memória do projeto (preço e regra de não copiar personagens de terceiros).
5. Testar, no tamanho de PC e de celular:
   - loja mostrando ECLIPSE com o preço e o preview girando;
   - compra com uma conta de teste temporária com 15.000 moedas, saldo descontado e personagem liberado;
   - equipar e recarregar a página para confirmar que ficou salvo;
   - uma partida com ele: correr, trocar de pista, pular, deslizar e perder;
   - tentativa de compra com saldo insuficiente recusada.
   A conta de teste é apagada no fim.

## Detalhes técnicos
- Dados: uma linha nova em `skins` (`eclipse`, `ECLIPSE`, 15000, sort 7). Sem mudança de esquema; `buy_skin` e `equip_skin` já cobrem compra, saldo e salvamento.
- `src/game/skins.ts`: novo estilo `"mage"` em `SkinStyle` e a entrada `eclipse`.
- `src/game/scene/Character.tsx`: bloco `skin.style === "mage"` com capuz (esfera cortada), máscara, manto ligado ao `cape` já animado, anel (torus) e runas emissivas. Só geometrias primitivas e materiais compartilhados, sem texturas novas nem sombras extras, para manter leve no Android.
- `src/routes/loja.tsx`: troca do subtítulo.
- Sem novos sistemas, tabelas ou funções.
