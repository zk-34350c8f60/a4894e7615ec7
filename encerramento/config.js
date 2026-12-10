/* =====================================================================
   HYAKKIZIN1 · ENCERRAMENTO DA LIVE — CONFIGURAÇÃO
   Tudo o que você precisa mudar está AQUI. Salve o arquivo e clique em
   "Atualizar cache do navegador atual" (ou F5) na Browser Source do OBS.
   (Não apague vírgulas nem aspas. Texto vai sempre entre "aspas".)
   Posições e tamanhos são em pixels da arte 1920x1080 — a cena escala
   sozinha para 2560x1440 (ou qualquer outra resolução).
   ===================================================================== */
window.ENC_CONFIG = {
  /* ---------- SOM DE TRANSIÇÃO DE CENA (sutil, sintetizado, SEM arquivo de áudio) ----------
     Toca UMA vez quando esta fonte aparece (ao entrar na cena no OBS). Desligado por padrão:
     troque ativado para true quando quiser testar. Não altera nenhuma animação da overlay.
     TESTE FÁCIL: abra o index.html no Chrome com  ?som=teste  no fim do endereço e clique na
     página para ouvir o som (ignora as travas). Para testar no OBS: coloque ?som=1 na URL da fonte.

     OBS (importante): na Browser Source marque "Controlar áudio via OBS". Assim o som aparece
     no Mixer de áudio, com fader próprio e medidor, e você ajusta o volume por lá também.
     Em "Propriedades avançadas de áudio" deixe em "Monitorar e saída" se quiser ouvir no fone,
     ou "Somente saída" para ir só para a live. Se a fonte estiver SEM essa opção, o OBS pode
     deixar o som mudo.                                                                          */
  somTransicao: {
    ativado: true,       // <<< true liga o som | false (padrão) = desligado, nada é carregado
    tipo: "vazio",        // abertura (ar escuro que cresce + impacto grave) | vazio (impacto que afunda, ar que some)
                          // | pulso (sopro curto + batida seca) | lamina (corte de ar + batida) | abismo (drone de sub)
    volume: 0.4,          // 0 a 1, ajuste fino (passo 0.01). Curva suave: 0.25 = quase subliminar | 0.40 = discreto (padrão) | 0.70 = presente. Pico máximo ~-10 dBFS
    atraso: 0,            // segundos de espera antes de tocar (para casar com a animação de entrada)
    reverb: 0.4,          // 0 a 1: "ar" em volta do som (0 = seco)
    graves: 1,            // 0 a 1.5: quanto de grave (0 tira o corpo grave)
    gatilho: "visivel",   // "visivel" = toca quando a fonte aparece | "ativo" = só quando a cena vai pro programa (ao vivo)
    tocarAoCarregar: true,// toca quando a página abre já visível (OBS com "Desligar fonte quando não estiver visível")
    tocarAoMostrar: true, // toca quando o OBS avisa que a fonte voltou a ficar visível
    pararAoOcultar: true, // se a fonte for ocultada enquanto toca: fade-out rápido (sem som "vazando" pra outra cena)
    intervaloMin: 3       // segundos mínimos entre dois sons, mesmo se recarregar a página (anti-disparo duplo)
  },

  /* ---------- MENSAGEM DE ENCERRAMENTO ---------- */
  texto: {
    kicker:   { ativado: true, texto: "LIVE ENCERRADA", tamanho: 24, dy: 0 },   // linha pequena por cima (dy: sobe/desce)
    destaque: "OBRIGADO",         // palavra grande dourada
    linha2:   { ativado: true, texto: "ATÉ A PRÓXIMA", tamanho: 46, dy: 0 },    // linha por baixo
    proxima:  { ativado: false, texto: "PRÓXIMA LIVE · AMANHÃ ÀS 20:00", tamanho: 24, dy: 0 },  // aviso opcional (mude o texto e ative)
    y: 766,                       // posição vertical da palavra grande (topo da caixa)
    tamanho: 164,                 // tamanho da palavra grande
    larguraMax: 1100,             // largura máxima da palavra grande (encolhe sozinha se passar)
    inclinacao: -9,               // inclinação das letras em graus (0 = retas)
    suavizacao: 2                 // nitidez dos textos: 2 = supersampling (recomendado) | 3 = mais suave | 1 = pixel nativo
  },

  /* ---------- REDES SOCIAIS (sem @) ----------
     disposicao: "coluna" = lista vertical à direita (x/y abaixo)
                 "linha"  = as quatro numa linha, centralizadas (y abaixo)          */
  redes: {
    ativadas: true,
    disposicao: "coluna",
    x: 64,                        // distância da borda direita (coluna)
    y: 236,                       // topo da lista (coluna) ou posição vertical (linha)
    espacamento: 84,              // distância entre uma rede e a seguinte
    escala: 1,                    // 1 = normal | 1.2 = maior | 0.8 = menor
    efeitos: {                    // intensidade dos efeitos dos ícones (0 desliga, 1 = normal, 1.5 = mais forte)
      brilho: 1,                  // brilho pulsante (bloom) na cor da rede
      reflexo: 1,                 // reflexo de luz que atravessa o ícone
      estrelas: 1,                // brilho em cruz que pisca no ícone
      lampejo: 1,                 // linha de luz que cruza o ícone de tempos em tempos
      flutuacao: 1                // ícone flutuando de leve
    },
    lista: [
      { rede: "tiktok",  nome: "TIKTOK",  usuario: "HYAKKIZIN1" },
      { rede: "youtube", nome: "YOUTUBE", usuario: "HYAKKIZIN1" },
      { rede: "twitch",  nome: "TWITCH",  usuario: "HYAKKIZIN1" },
      { rede: "livepix", nome: "LIVEPIX", usuario: "HYAKKIZIN1" }
    ]
    // "rede" aceita: tiktok, youtube, twitch, livepix
  },

  /* ---------- MARCA D'ÁGUA / ASSINATURA ---------- */
  marca: {
    ativada: true,
    texto: "MADE BY HYAKKIZIN",
    y: 1046,                      // posição vertical
    tamanho: 21,
    opacidade: 0.95,
    brilho: 1                     // intensidade do brilho/pulso (0 = desliga)
  },

  /* ---------- CHAT (lado esquerdo, lê o chat da Twitch sem login) ----------
     modo: "twitch" = chat real do canal | "simulacao" = mensagens de exemplo em ciclo
     Teste rápido pelo endereço: index.html?chat=sim  (simulação)  |  ?chat=off  (esconde)
     x / y / largura / altura em px da arte 1920x1080.                              */
  chat: {
    ativado: true,
    modo: "twitch",
    canal: "hyakkizin1",
    titulo: "CHAT",
    mostrarEstado: true,          // "LIGADO / A LIGAR / SIMULAÇÃO" pequeno ao lado do título
    textoVazio: "As mensagens do chat aparecem aqui",
    x: 64, y: 236, largura: 420, altura: 620,
    maxMensagens: 7,              // máximo de mensagens visíveis (a altura também limita)
    linhasMax: 3,                 // linhas máximas por mensagem
    tamanhoTexto: 25, tamanhoNome: 22,
    mostrarAvatar: true,          // foto de perfil (se falhar, aparece a inicial)
    mostrarBadges: true,          // STREAMER / MOD / VIP / SUB
    mostrarHora: false,
    tempoVida: 0,                 // segundos até a mensagem sumir (0 = só sai quando chega outra)
    ocultarComandos: false,       // true = esconde mensagens que começam por "!"
    ocultarBots: [],              // logins a esconder, ex.: ["nightbot", "streamelements"] (vazio = mostra tudo)
    intervaloEntrada: 0.38,       // segundos entre uma mensagem e a seguinte entrar (fluxo do chat)
    filaMax: 30,                  // mensagens esperando quando o chat enche muito
    suavizacao: 2,                // nitidez do texto do chat: 2 = supersampling (recomendado) | 3 = mais suave | 1 = pixel nativo
    efeitos: {                    // 0 desliga, 1 = normal, 1.5 = mais forte
      fumaca: 1,                  // fumaça clara ao lado das barras
      led: 1,                     // brilho LED + faísca nas barras
      nomes: 1,                   // brilho que passa pelos nomes
      avatar: 1,                  // reflexo no ícone/foto de perfil
      cabecalho: 1                // bolinha, "CHAT" e linha com luz correndo
    },
    cores: {
      barra: "",                  // vazio = dourado do tema (cores.ouro)
      nome: "",                   // vazio = dourado claro do tema (cores.ouroClaro)
      texto: "#f1eefc",
      fundo: "10,8,24",           // R,G,B do véu de vidro atrás de cada mensagem
      fundoOpacidade: 0.5,        // 0 = sem véu
      corTwitchNoNome: false      // true = usa a cor do nome escolhida na Twitch
    },
    simulacao: {
      intervalo: 3.2,             // segundos entre mensagens
      mensagens: [                // [nome, texto, badge opcional: "sub" | "mod" | "vip" | "str"]
        ["IoniaMid", "Valeu pela live, Hyakki! Foi demais", "sub"],
        ["luaazul", "Essa arte do Zed está linda demais"],
        ["kuro.gg", "Amanhã tem mais? Já deixei o lembrete", "vip"],
        ["Mika", "Boa noite, pessoal! Até a próxima ✨", "sub"],
        ["shen_na_moita", "Ótima partida de Zed hoje"],
        ["HyakkiMod", "Obrigado a todos que vieram! Sigam o canal", "mod"]
      ]
    }
  },

  /* ---------- CORES (hex) — paleta tirada da arte ---------- */
  cores: {
    ouro:       "#ffb43a",   // dourado/âmbar das lâminas
    ouroClaro:  "#ffe7ae",   // brilho claro do dourado
    energia:    "#6f7bff",   // azul/roxo da energia
    energiaClara: "#a9b8ff", // azul claro (brilhos finos)
    violeta:    "#9a63ff"    // roxo (fitas e névoa)
  },

  /* ---------- FUNDO ----------
     estatico: true  = o cenário fica 100% PARADO (sem zoom, deslize, respiração ou deslocamento). Só luz e atmosfera por cima.
     estatico: false = volta o movimento lento do cenário (efeitos.movimentoFundo e efeitos.respiracao passam a valer).        */
  fundo: {
    estatico: true,
    garras: {            // PROTEÇÃO DAS GARRAS (as lâminas escuras atrás do Zed): menos neblina por cima delas, para não parecerem cortadas/lavadas
      neblina: 0.38,     // quanto da neblina e das luzes de ambiente resta na zona das garras (1 = como antes, 0 = nenhuma)
      larguraZona: 820,  // tamanho da zona protegida (px da arte 1920x1080); fora dela a neblina continua normal
      alturaZona: 640,
      centroX: 960,
      centroY: 400
    }
  },


  /* ---------- ZED (recortado da arte, em camada própria) ----------
     ativado: false = volta para a arte inteira, sem animar o Zed separado.                */
  zed: {
    ativado: true,
    respiracao: 0.5,        // inchar/desinchar suave do corpo (1 = antigo)
    flutuacao: 0.5,         // sobe e desce de leve (1 = antigo)
    rotacao: 0.4,           // balanço bem pequeno (1 = antigo)
    paralaxe: 0.35,       // o Zed desliza um pouco em relação ao cenário parado (1 = antigo, ±7px; 0.35 = ±2px, sem desencaixar das garras)
    pulsoAzul: 1,         // energia azul/roxa da armadura pulsando
    brilhoOuro: 1,        // dourado das lâminas respirando
    reflexo: 1,           // reflexo de luz que varre as lâminas douradas do Zed
    emenda: {             // CAMUFLAGEM da emenda entre o Zed recortado e as garras do cenário (segue o Zed)
      sombra: 1,          // sombra de contato por fora do contorno do Zed (0 = sem, 1 = padrão)
      nevoa: 1            // névoa fina, na cor da arte, sobre a emenda (0 = sem, 1 = padrão, 1.3 = mais forte)
    }
  },

  /* ---------- ATMOSFERA: efeitos dinâmicos por cima do fundo (o cenário e o Zed não se mexem por causa deles) ----------
     Cada tipo tem: ativado (true/false), intensidade (1 = normal, 0 = some, 1.5 = mais forte), velocidade e, quando faz sentido, quantidade e cores.
     Cor vazia ("") = usa a cor da paleta em "cores". Para aliviar o OBS: baixe fps, qualidade ou quantidade, ou desligue o que não quiser.   */
  atmosfera: {
    ativado: true,       // liga/desliga TODA a atmosfera de uma vez
    velocidade: 1,       // velocidade geral dos efeitos desta seção
    qualidade: 1,        // resolução dos efeitos em canvas (0.5 = mais leve, 1.25 = mais nítido)
    fps: 60,             // limite de quadros por segundo da atmosfera (60 = fluido como o resto; 45 ou 30 = mais leve). Se o PC não aguentar 60, recua sozinho para 45 (fpsAuto)
    fpsAuto: true,       // true = se o navegador entregar menos de ~42 quadros por segundo por 3 s, volta ao limite leve (45) em vez de engasgar; false = fica sempre no fps acima

    fumaca: {            // fumaça energética que atravessa a cena (azul, violeta e ouro)
      ativado: true, intensidade: 1, velocidade: 1,
      cores: { azul: "", ouro: "", violeta: "" }
    },
    feixes: {            // faixas largas e suaves de luz que balançam e pulsam
      ativado: true, intensidade: 1, velocidade: 1,
      corOuro: "", corAzul: ""
    },
    pulso: {             // clarão de energia que se abre atrás do Zed de tempos em tempos
      ativado: true, intensidade: 1, intervalo: 5,  // intervalo em segundos
      cor: ""
    },
    bokeh: {             // luzes grandes e desfocadas, bem sutis, ao fundo
      ativado: true, intensidade: 1, quantidade: 1, velocidade: 1
    },
    brasas: {            // brasas flutuando em 3 profundidades (longe, meio, perto)
      ativado: true, intensidade: 1, quantidade: 1, velocidade: 1, tamanho: 1,
      cor: "", corClara: ""
    },
    faiscas: {           // rajadas de faíscas em arco que saem dos pontos brilhantes da arte
      ativado: true, intensidade: 1, quantidade: 1, velocidade: 1, intervalo: 1.6,  // intervalo médio entre rajadas (s)
      corOuro: "", corAzul: ""
    },
    arcos: {             // arcos de energia curvos e lisos que brotam da armadura e se abrem para os lados
      ativado: true, intensidade: 1, quantidade: 1, velocidade: 1, intervalo: 1.3,  // intervalo médio (s)
      corOuro: "", corAzul: "", corVioleta: ""
    },
    neblinaBaixa: {      // faixa de neblina dourada e violeta rente à base do Zed (some antes dos textos)
      ativado: true, intensidade: 1, velocidade: 1,
      corOuro: "", corVioleta: ""
    },
    brilhos: {           // cintilações em cruz sobre os brilhos da arte
      ativado: true, intensidade: 1, quantidade: 1, velocidade: 1,
      cor: ""
    },
    poeira: {            // poeira de luz: pontinhos nítidos que cintilam e sobem devagar (substitui os fiapos antigos)
      ativado: true, intensidade: 1, quantidade: 1, velocidade: 1,
      cor: ""            // "" = dourado claro e um pouco de azul
    }
  },

  /* ---------- EFEITOS (1 = padrão, 0 = desliga, 1.5 = mais forte) ---------- */
  efeitos: {
    velocidade: 1,        // velocidade geral de TODAS as animações (0.5 = metade, 2 = dobro)
    fps: 60,              // limite de quadros das fitas/lampejos/título (fx.js). 60 = fluido (padrão); 30 = mais leve. Se o PC não aguentar 60, recua sozinho para 30 (fpsAuto)
    fpsAuto: true,        // true = se o navegador entregar menos de ~42 quadros por segundo por 3 s, volta ao limite leve (30); false = fica sempre no fps acima
    movimentoFundo: 1,    // só vale com fundo.estatico = false: deslize/zoom lento do cenário (ganha sobra automática, nunca mostra borda)
    respiracao: 1,        // só vale com fundo.estatico = false: "respirar" da arte inteira (também controla a flutuação do texto)
    brilhoAzul: 1,        // pulso da energia azul/roxa do cenário (lâminas azuis)
    brilhoDourado: 1,     // brilho respirando nas áreas douradas do cenário (fumaça âmbar)
    reflexo: 1,           // reflexo de luz que varre o dourado do cenário
    reflexoAzul: 1,       // brilho que viaja pela lâmina azul da direita
    aura: 1,              // halo violeta/dourado atrás do Zed
    raios: 1,             // raios de luz suaves atrás do Zed
    nevoa: 1,             // névoa em movimento (âmbar e violeta)
    fitas: 1,             // fitas de energia que flutuam (quantidade)
    particulas: 0.4,      // fiapos finos antigos (poucos; a poeira nítida agora é atmosfera.poeira). 0 = desliga
    luzAmbiente: 1,       // manchas de luz grandes (dourado, azul, violeta) que respiram por cima do fundo parado
    varredura: 1,         // faixa de luz suave que atravessa a cena de tempos em tempos
    lampejos: 1,          // lampejos de luz alongados nos olhos, ombros e peito
    vinheta: 1,           // escurecimento das bordas
    titulo: {             // efeitos do título "OBRIGADO"
      impacto: 1,         // fitas de energia que explodem das letras na entrada
      pulsoIntervalo: 12, // a cada quantos segundos o título dá um pulso de energia (0 = nunca)
      arcos: 1,           // arcos de energia que passam pelas letras
      brasas: 1           // brasas douradas que sobem das letras
    },
    intro: true           // animação de entrada ao abrir a cena (false = aparece direto)
  },

  /* ---------- FUNDO E IMAGENS ---------- */
  imagens: {
    fundo:      "img/fundo.jpg",             // cenário SEM o Zed
    fundoCompleto: "img/fundo-completo.jpg", // arte inteira (usada só se zed.ativado = false)
    zed:        "img/zed.webp",              // Zed recortado
    zedOuro:    "img/zed-ouro.webp",         // brilho dourado só do Zed
    zedAzul:    "img/zed-azul.webp",         // energia azul só do Zed
    zedSombra:  "img/zed-sombra.webp",       // sombra de contato do contorno do Zed (camuflagem da emenda)
    zedNevoa:   "img/zed-nevoa.webp",        // névoa fina sobre a emenda do Zed
    laminaOuro: "img/lamina-ouro.webp",
    energiaAzul:"img/energia-azul.webp",
    nevoaAmbar: "img/neblina-ambar.webp",
    nevoaVioleta:"img/neblina-violeta.webp",
    fumacaA:    "img/fumaca-1.webp",         // fumaça (atmosfera)
    fumacaB:    "img/fumaca-2.webp"
  },

  /* ---------- ESCALA ----------
     modo: "cobrir" = preenche a tela toda (corta o excesso) | "conter" = mostra tudo (pode sobrar borda) */
  escala: { modo: "cobrir" }
};
