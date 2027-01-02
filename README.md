# Nutri Treino

App Android pessoal que junta nutricionista e personal trainer.

## Questionário e plano de perda de peso
- Na primeira abertura pergunta idade, altura, peso atual, peso-objetivo, ritmo (0,25 / 0,5 / 0,75 kg por semana) e o pequeno-almoço habitual
- Define um défice calórico gradual (nunca abaixo de um mínimo seguro) e mostra a data prevista e o progresso face ao esperado
- De 15 em 15 dias pede o peso e revê o plano: se perderes devagar baixa 100–150 kcal/dia, se perderes depressa demais sobe (o ajuste pode ser anulado)
- Sugere lanches a meio da manhã e a meio da tarde dentro do orçamento de calorias, com dicas para o pequeno-almoço

## Alimentação (família toda)
- Troca livre em qualquer refeição dos dias com ementa: registas o que comeste e as contas do dia ajustam-se (e o prato sai da lista de compras)
- Toca no nome de um prato para ver a receita completa: tempo, ingredientes nas quantidades a cozinhar e passos numerados; desmarca os ingredientes que já tens e eles saem da lista de compras
- Ementa semanal de almoços e jantares portugueses (peixe e carne alternados, leguminosas a meio da semana), com botão ⇄ que sugere pratos alternativos (o recomendado primeiro): só nesse dia ou para sempre (pratos de que não gostam, repostos no Perfil); a lista de compras atualiza sozinha
- Doses calculadas para cada pessoa da família pela idade; as tuas porções ajustam-se ao treino de cada dia
- Pequeno-almoço e lanches pré/pós-treino só para ti
- Metas diárias de calorias, proteína, hidratos e gordura: mais altas em dias de ginásio e futebol, mais baixas em dias de descanso ou quando marcas "Não fiz"
- O jantar faz-se a dobrar e é o almoço do dia seguinte; segunda ao almoço são sempre as sobras de domingo (com ou sem ementa ao domingo)
- Dias com ementa configuráveis no Perfil (por defeito segunda a quinta); nos outros dias registas o que comeste (lista de ~100 pratos e bebidas portuguesas, ou à mão) e a app soma calorias e proteína
- Lista de compras semanal por secção do supermercado, com partilha (WhatsApp, etc.)
- Exclusões: peixe, marisco, porco, carne, lactose, glúten, ovo, frutos secos

## Treino
- 4 dias de ginásio de 40 min em rotação A (peito/ombros/tríceps) → B (pernas) → C (costas/bíceps) → D (corpo inteiro e core)
- Cada treino: circuito funcional → máquinas → cardio para queimar gordura
- Fotos de início e fim de cada exercício e passos para o fazer corretamente (fotos: free-exercise-db, domínio público)
- 1 dia de futebol (1 h) configurável; sábado e domingo de descanso
- Botão ⇄ Trocar em cada exercício: alternativas para os mesmos músculos (a recomendada primeiro), só para hoje (máquina ocupada) ou de vez no plano
- Registo de kg e repetições por série, sugestão de progressão e temporizador de descanso com vibração
- Se falhares um treino, o próximo dia de ginásio retoma onde ficaste

## Instalar
Cada envio para `main` compila um APK novo (GitHub Actions).
1. No telemóvel, abre o repositório → **Releases** → descarrega o `NutriTreino-v1.0.X.apk` mais recente
2. Abre o ficheiro e permite "instalar de fontes desconhecidas"
3. As versões seguintes instalam por cima sem perder os dados

## Nota
Valores nutricionais aproximados para adultos saudáveis. Não substitui um nutricionista nem um personal trainer.
