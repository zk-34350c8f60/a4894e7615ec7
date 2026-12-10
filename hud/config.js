/* =====================================================================
   HYAKKIZIN1 · HUD IN-GAME (redes sociais rotativas) — CONFIGURAÇÃO
   Tudo o que você precisa mudar está AQUI. Salve o arquivo e clique em
   "Atualizar cache" (ou F5) na Browser Source do OBS.
   (Não apague vírgulas nem aspas. Texto vai sempre entre "aspas".)

   OBS: Browser Source apontando para o index.html desta pasta,
        1920x1080 ou 2560x1440, fundo transparente (sem CSS personalizado).
   ===================================================================== */
window.HUD_CONFIG = {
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
    ativado: false,       // <<< true liga o som | false (padrão) = desligado, nada é carregado
    tipo: "pulso",        // abertura (ar escuro que cresce + impacto grave) | vazio (impacto que afunda, ar que some)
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

  /* ---------- POSIÇÃO E TAMANHO ----------
     ancora: onde a peça fica presa na tela
        "superior-esquerda" | "superior-direita" | "superior-centro"
        "inferior-esquerda" | "inferior-direita" | "inferior-centro"
     x / y : distância da borda, em px da arte 1920x1080 (escala sozinho para 2560x1440)
     escala: 1 = normal | 0.8 = menor | 1.2 = maior                                   */
  posicao: {
    ancora: "superior-esquerda",
    x: 40,
    y: 36,
    escala: 1
  },

  /* ---------- ROTAÇÃO DAS REDES ---------- */
  rotacao: {
    ativada: true,        // false = fica parado na primeira rede
    duracao: 6,           // <<< segundos que cada rede fica na tela (turno)
    inicio: 0.6,          // segundos de espera antes de a primeira rede aparecer
    ordem: "sequencia",   // "sequencia" = na ordem da lista | "aleatoria"
    barra: true,          // linha de luz que mostra o tempo do turno
    indicadores: true     // tracinhos que mostram qual rede está ativa
  },

  /* ---------- TRANSIÇÃO ENTRE UMA REDE E OUTRA ----------
     estilo: "deslizar"  = sai para um lado, entra do outro (escalonado)
             "fade"      = só esmaece, bem discreto
             "zoom"      = aproxima / afasta suavemente
             "varredura" = uma faixa de luz varre e revela a próxima rede
     suavidade: "suave" | "rapida" | "elastica" | "linear"                      */
  transicao: {
    estilo: "deslizar",
    duracao: 0.75,        // <<< velocidade da transição, em segundos (0.4 = rápida | 1.2 = lenta)
    direcao: "cima",      // só no "deslizar": "cima" | "baixo" | "esquerda" | "direita"
    distancia: 20,        // quanto o texto anda ao deslizar (px da arte)
    suavidade: "suave",
    escalonar: 0.07,      // atraso entre ícone, nome e @ (0 = tudo junto)
    brilho: true          // faixa de luz que cruza a linha a cada troca
  },

  /* ---------- REDES SOCIAIS ----------
     Para DESATIVAR uma rede sem apagar: ativada: false
     "rede" aceita: tiktok, youtube, twitch, livepix
     "nome"   = rótulo pequeno em cima | "usuario" = nick grande (escreva sem @)
     Cores (opcionais, hex): "cor" = cor principal da rede | "cor2" = cor secundária (segunda luz do ícone)
     "brilho" = força do brilho/energia desta rede (1 = normal, 1.5 = mais forte, 0 = sem brilho)
     "duplo"  = true liga o efeito cromático de duas cores no ícone (padrão: só TikTok)
     Padrões: TikTok ciano+rosa | YouTube vermelho+laranja | Twitch roxo+magenta | LivePix verde+menta */
  redes: {
    lista: [
      { rede: "tiktok",  ativada: true, nome: "TIKTOK",  usuario: "HYAKKIZIN1" },
      { rede: "youtube", ativada: true, nome: "YOUTUBE", usuario: "HYAKKIZIN1" },
      { rede: "twitch",  ativada: true, nome: "TWITCH",  usuario: "HYAKKIZIN1" },
      { rede: "livepix", ativada: true, nome: "LIVEPIX", usuario: "HYAKKIZIN1" }
      // exemplo com cores próprias: { rede: "twitch", nome: "TWITCH", usuario: "HYAKKIZIN1", cor: "#9146ff", cor2: "#ff4fd8", brilho: 1.3 }
    ]
  },

  /* ---------- VISUAL DA PEÇA ---------- */
  visual: {
    larguraMin: 280,      // largura mínima (a peça cresce sozinha se o nick for grande)
    tamanhoNome: 19,      // letras pequenas (TIKTOK, YOUTUBE...)
    tamanhoUsuario: 34,   // nick grande
    tamanhoIcone: 50,     // ícone da rede
    mostrarNome: true,    // false = esconde o rótulo pequeno
    mostrarIcone: true,   // false = esconde o ícone
    divisor: true         // traço inclinado entre o ícone e o texto
  },

  /* ---------- EFEITOS (1 = padrão | 0 = desliga | 1.5 = mais forte) ---------- */
  efeitos: {
    intro: true,              // animação de entrada ao abrir a fonte no OBS
    brilhoIcone: 1,           // luz atrás do ícone, em duas cores (0 desliga)
    pulsoIcone: 1,            // o brilho do ícone pulsa (0 = fica parado)
    metalico: 1,              // acabamento cromado/metálico do ícone (0 = ícone liso)
    energiaIcone: 1,          // fio de luz que corre pelo contorno do ícone + fagulhas (0 desliga)
    reflexo: 1,               // brilho que passa pelas letras e pelo ícone
    reflexoIntervalo: 4.2,    // segundos entre um reflexo e outro
    linha: 1,                 // intensidade da linha de luz (0 esconde a linha)
    particulas: 1             // fiapos de energia que sobem da linha (0 desliga)
  },

  /* ---------- CORES (hex) ---------- */
  cores: {
    principal: "#3fa9ff",     // azul da energia
    claro:     "#bfe8ff",     // brilho / gelo
    destaque:  "#7ff0ff"      // ciano
  },

  /* ---------- NITIDEZ DOS TEXTOS ----------
     2 = supersampling (recomendado, sem serrilhado) | 3 = ainda mais suave | 1 = pixel nativo */
  texto: {
    suavizacao: 2,
    suavidadeBorda: 1.4   // 0 = bordas secas | 0.7 = suaves | 1.4 = bem suaves (padrão) | 2 = máximo
  }
};
