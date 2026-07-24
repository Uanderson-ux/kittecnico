/**
 * ChatWidget.js - Gerenciador do Launcher e Lazy Loading do Chat
 */

(function () {
  // Configuração e Estados
  const STORAGE_KEY = 'ana_chat_history';
  let chatWindowInstance = null;
  let hasHistory = false;
  try {
    hasHistory = localStorage.getItem(STORAGE_KEY) !== null;
  } catch (e) {
    console.warn('LocalStorage is disabled/unavailable:', e);
  }

  // 1. Injetar folha de estilos CSS dinamicamente
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./chat.css', import.meta.url).href;
  document.head.appendChild(link);

  // 2. Aguardar o DOM estar pronto para montar o Launcher
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLauncher);
  } else {
    initLauncher();
  }

  function initLauncher() {
    // Criar elemento do botão flutuante (Launcher)
    const launcher = document.createElement('div');
    launcher.id = 'ana-chat-launcher';
    launcher.className = 'ana-chat-launcher';
    launcher.setAttribute('aria-label', 'Abrir chat com a Ana');
    launcher.innerHTML = `
      <i class="fa-solid fa-comments"></i>
      <div class="ana-chat-badge"></div>
      <div class="ana-chat-badge-pulse"></div>
    `;

    document.body.appendChild(launcher);

    // Ouvinte de clique para abrir o chat
    launcher.addEventListener('click', () => {
      openChatWindow();
    });

    // 3. Temporizador de 3 segundos para mensagem inicial
    // Só dispara se não houver histórico de conversa salvo localmente
    if (!hasHistory) {
      setTimeout(showInitialSpeechBubble, 3000);
    }
  }

  // Exibe o balão de fala inicial próximo ao botão flutuante
  function showInitialSpeechBubble() {
    // Se o usuário já abriu o chat nesse meio tempo, ignora
    if (chatWindowInstance && chatWindowInstance.isOpen()) return;
    if (document.getElementById('ana-speech-bubble')) return;

    const bubble = document.createElement('div');
    bubble.id = 'ana-speech-bubble';
    bubble.className = 'ana-chat-speech-bubble';
    bubble.innerHTML = `
      <div class="bubble-header">
        <span>Ana • Consultora</span>
        <span class="bubble-close" id="ana-bubble-close" title="Fechar"><i class="fa-solid fa-xmark"></i></span>
      </div>
      <div>Olá 👋 Eu sou a Ana, consultora virtual do Kit Técnico. Quer ajuda com alguma dúvida ou instalação?</div>
      <div class="bubble-footer" id="ana-bubble-start">Conversar agora</div>
    `;

    document.body.appendChild(bubble);

    // Eventos do balão de fala
    document.getElementById('ana-bubble-close').addEventListener('click', (e) => {
      e.stopPropagation();
      closeSpeechBubble();
    });

    document.getElementById('ana-bubble-start').addEventListener('click', (e) => {
      e.stopPropagation();
      closeSpeechBubble();
      openChatWindow();
    });
  }

  function closeSpeechBubble() {
    const bubble = document.getElementById('ana-speech-bubble');
    if (bubble) {
      bubble.style.opacity = '0';
      bubble.style.transform = 'translateY(15px)';
      bubble.style.transition = 'all 0.3s ease';
      setTimeout(() => bubble.remove(), 300);
    }
  }

  // Carrega e abre a janela de chat de forma assíncrona (Lazy Loading)
  async function openChatWindow() {
    closeSpeechBubble();

    // Se já foi instanciada, apenas alterna a visibilidade
    if (chatWindowInstance) {
      chatWindowInstance.toggle();
      return;
    }

    // Caso contrário, carrega os arquivos js necessários e inicializa
    try {
      // Importar dinamicamente os componentes do chat
      const { ChatWindow } = await import('./ChatWindow.js');
      
      chatWindowInstance = new ChatWindow();
      await chatWindowInstance.init();
      chatWindowInstance.open();
    } catch (err) {
      console.error('Falha ao carregar a janela de chat do assistente:', err);
    }
  }
})();
