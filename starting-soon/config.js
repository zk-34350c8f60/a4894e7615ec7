/* =====================================================================
   HYAKKIZIN1 · STARTING SOON (Zed azul) — CONFIGURAÇÃO
   Tudo o que precisas de mudar está AQUI. Guarda o ficheiro e carrega
   em "Atualizar cache" / F5 na Browser Source do OBS.
   (Não apagues vírgulas nem aspas. Texto vai sempre entre "aspas".)
   ===================================================================== */
window.SS_CONFIG = {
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
    tipo: "abertura",     // abertura (ar escuro que cresce + impacto grave) | vazio (impacto que afunda, ar que some)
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

  /* ---------- TEXTO PRINCIPAL ---------- */
  texto: {
    destaque: "STREAM",          // palavra grande, com mais destaque
    linha2:   "JÁ VAI COMEÇAR", // linha por baixo
    larguraMax: 980,             // largura máxima da palavra grande (px da arte 1920)
    tamanho: 236,                // tamanho da palavra grande
    tamanhoLinha2: 54,           // tamanho da linha 2
    suavizacao: 2                // nitidez dos textos: 2 = supersampling (recomendado) | 1 = pixel nativo | 3 = mais suave
  },

  /* ---------- CRONÓMETRO / CONTAGEM DECRESCENTE ----------
     PARA MUDAR A DURAÇÃO: troca só o número de "minutos"
     (por exemplo 5 ou 10) e carrega em "Atualizar cache".            */
  contagem: {
    ativada: true,               // true = mostra | false = esconde
    minutos: 5,                  // <<< 5, 10, 15... (o que quiseres)
    segundos: 0,                 // segundos extra (opcional)
    modo: "duracao",             // "duracao" = conta os minutos acima a partir do momento em que a cena abre
                                 // "horario" = conta até à hora de "horaInicio" (se já passou, é amanhã)
    horaInicio: "20:00",         // só no modo "horario" — formato "HH:MM" (24h)
    formato: "auto",             // "auto" | "mm:ss" | "hh:mm:ss"
    rotulo: "COMEÇA EM",         // texto pequeno por cima dos números ("" = sem texto)
    rotuloFim: "",               // texto pequeno quando chega a zero ("" = mantém o mesmo; os números ficam em 00:00)
    esconderNoFim: false,        // true = o cronómetro some quando chega a zero
    barraProgresso: true,        // linha de luz por baixo
    glitch: {                    // efeito de glitch quando chega a 00:00
      ativado: true,             // true = liga | false = desliga
      intensidade: 1,            // 0.5 = suave | 1 = normal | 2 = forte
      duracao: 1.4,              // segundos de cada rajada de glitch
      intervalo: 2.6             // segundos de pausa entre rajadas
    }
  },

  /* ---------- REDES SOCIAIS (sem @) ----------
     disposicao: "laterais" = duas de cada lado do cronómetro (usa o espaço livre)
                 "linha"    = as quatro numa linha em baixo                        */
  redes: {
    ativadas: true,
    disposicao: "laterais",
    lista: [
      { rede: "tiktok",  nome: "TIKTOK",  usuario: "HYAKKIZIN1" },
      { rede: "youtube", nome: "YOUTUBE", usuario: "HYAKKIZIN1" },
      { rede: "twitch",  nome: "TWITCH",  usuario: "HYAKKIZIN1" },
      { rede: "livepix", nome: "LIVEPIX", usuario: "HYAKKIZIN1" }
    ]
    // "rede" aceita: tiktok, youtube, twitch, livepix
  },

  /* ---------- MARCA D'ÁGUA ---------- */
  marca: {
    ativada: true,
    texto: "MADE BY HYAKKIZIN",
    opacidade: 0.95,
    brilho: 1                    // intensidade do brilho/pulso (0 = desliga)
  },

  /* ---------- CHAT (lado esquerdo, lê o chat da Twitch sem login) ----------
     modo: "twitch" = chat real do canal | "simulacao" = mensagens de exemplo em ciclo
     Teste rápido pelo endereço: index.html?chat=sim  (simulação)  |  ?chat=off  (esconde)
     x / y / largura / altura em px da arte 1920x1080 (escala sozinho para 2560x1440). */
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
    tempoVida: 0,                 // segundos até a mensagem desaparecer (0 = só sai quando chega outra)
    ocultarComandos: false,       // true = esconde mensagens que começam por "!"
    ocultarBots: [],              // logins a esconder, ex.: ["nightbot", "streamelements"] (vazio = mostra tudo, como no HUD v8)
    intervaloEntrada: 0.38,       // segundos entre uma mensagem e a seguinte a entrar (fluxo do chat)
    filaMax: 30,                  // mensagens à espera quando o chat enche muito
    suavizacao: 2,                // nitidez do texto do chat: 2 = supersampling (recomendado) | 3 = mais suave | 1 = pixel nativo
    efeitos: {                    // 0 desliga, 1 = normal, 1.5 = mais forte
      fumaca: 1,                  // fumaça branca ao lado das barras
      led: 1,                     // brilho LED + faísca nas barras
      nomes: 1,                   // brilho que passa pelos nomes
      avatar: 1,                  // reflexo no ícone/foto de perfil
      cabecalho: 1                // bolinha, "CHAT" e linha com luz a correr
    },
    cores: {
      barra: "",                  // vazio = azul do tema (cores.principal)
      nome: "",                   // vazio = gelo do tema (cores.claro)
      texto: "#eaf4ff",
      fundo: "6,14,32",           // R,G,B do véu de vidro atrás de cada mensagem
      fundoOpacidade: 0.5,        // 0 = sem véu
      corTwitchNoNome: false      // true = usa a cor do nome escolhida na Twitch
    },
    simulacao: {
      intervalo: 3.2,             // segundos entre mensagens
      mensagens: [                // [nome, texto, badge opcional: "sub" | "mod" | "vip" | "str"]
        ["IoniaMid", "Cheguei! Vai de Zed nessa próxima?", "sub"],
        ["luaazul", "Essa arte do Zed está linda demais"],
        ["kuro.gg", "Quero ver o matchup contra a Ahri 👀", "vip"],
        ["Mika", "Boa live, Hyakki! Já estou aqui", "sub"],
        ["shen_na_moita", "Qual runa vais usar hoje?"],
        ["HyakkiMod", "Lembrem-se de seguir o canal ✨", "mod"]
      ]
    }
  },

  /* ---------- PROTEÇÃO DO OMBRO / CAMUFLAGEM DO FUNDO ----------
     Sombra suave em volta do Zed (principalmente ombros e laterais) que acompanha a respiração e
     esconde qualquer emenda do fundo. O fundo (img/fundo.jpg) também foi limpo nesse ponto.      */
  protecaoOmbro: {
    ativada: true,
    intensidade: 1,         // sombra em volta do Zed: 0 desliga | 1 = normal | 1.5 = mais escura/forte (máx. 2)
    nevoaBorda: 1           // névoa que cobre a borda do Zed (ombros/garras): 0 desliga | 1 = normal | 1.5 = mais densa
  },

  /* ---------- CORES (hex) ---------- */
  cores: {
    principal: "#3fa9ff",   // azul da energia
    claro:     "#bfe8ff",   // brilho / gelo
    destaque:  "#7ff0ff"    // ciano dos relâmpagos
  },

  /* ---------- INTENSIDADE DOS EFEITOS (1 = padrão, 0 = desliga, 1.5 = mais forte) ---------- */
  efeitos: {
    respiracao: 1,        // respirar do personagem
    braco: 1,             // balanço da manopla/braço
    brilhoArmadura: 1,    // pulso azul da armadura e olhos
    raios: 1,             // feixes de luz do topo
    nevoa: 1,             // névoa/fumaça
    particulas: 1,        // brasas e poeira de luz (quantidade)
    energiaLateral: 1,    // fios de energia que vêm dos encapuzados
    relampagos: 1,        // relâmpagos na manopla, peito e título
    relampagoGrande: true,// descarga grande de vez em quando
    intervaloRelampago: 9,// segundos entre descargas grandes
    vinheta: 1,
    intro: true           // animação de entrada ao abrir a cena
  },

  /* ---------- CAMINHOS DAS IMAGENS (podes trocar por outras) ---------- */
  imagens: {
    fundo:   "img/fundo.jpg",
    corpo:   "img/zed-corpo.webp",
    braco:   "img/zed-braco.webp",
    brilho:  "img/zed-brilho.webp",
    bloom:   "img/zed-bloom.webp",
    nevoaA:  "img/neblina-a.webp",
    nevoaB:  "img/neblina-b.webp",
    sombra:  "img/zed-sombra.webp",
    nevoaBorda: "img/zed-nevoa-borda.webp"
  }
};
