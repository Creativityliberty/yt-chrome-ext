# InsForge x Chrome Extension - Module de Synchronisation Temps Réel

Guide complet pour synchroniser les données entre une page web visitée et votre base de données InsForge.

---

## 🎯 Objectif

Permettre à votre extension Chrome de :
1. **Extraire** des données d'une page web visitée
2. **Synchroniser** automatiquement avec InsForge DB
3. **Écouter** les changements en temps réel
4. **Notifier** l'utilisateur des mises à jour

---

## 📋 Architecture de Synchronisation

```
Page Web (DOM)
    ↓
Content Script (injector.js)
    ↓ [chrome.runtime.sendMessage]
Service Worker (background)
    ↓ [InsForge SDK]
InsForge Database
    ↓ [Realtime Channel]
Popup UI (mise à jour)
```

---

## 🔧 Implémentation

### 1. Content Script (`content/injector.js`)

Extrait les données de la page et les envoie au service worker.

```javascript
/* ═══════════════════════════════════════════════════
   Content Script - Page Data Extractor
   Injecté sur les pages web pour extraire des données
   ═══════════════════════════════════════════════════ */

// Fonction d'extraction (exemple : YouTube)
function extractPageData() {
    const pageData = {
        url: window.location.href,
        title: document.title,
        timestamp: new Date().toISOString(),
        
        // Extraction spécifique (adapter selon votre besoin)
        metadata: {
            description: document.querySelector('meta[name="description"]')?.content,
            author: document.querySelector('meta[name="author"]')?.content,
            keywords: document.querySelector('meta[name="keywords"]')?.content
        },
        
        // Exemple : extraire tous les liens
        links: Array.from(document.querySelectorAll('a')).map(a => ({
            text: a.textContent.trim(),
            href: a.href
        })).slice(0, 50) // Limiter à 50 liens
    };
    
    return pageData;
}

// Envoyer au service worker
function syncToBackground() {
    const data = extractPageData();
    
    chrome.runtime.sendMessage({
        action: 'sync-page-data',
        data: data
    }, (response) => {
        if (response?.success) {
            console.log('✅ Data synced to InsForge');
        } else {
            console.error('❌ Sync failed:', response?.error);
        }
    });
}

// Auto-sync au chargement de la page
if (document.readyState === 'complete') {
    syncToBackground();
} else {
    window.addEventListener('load', syncToBackground);
}

// Écouter les changements DOM (optionnel)
const observer = new MutationObserver((mutations) => {
    // Re-sync si changements importants détectés
    if (mutations.length > 10) {
        syncToBackground();
    }
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});
```

### 2. Service Worker (`background/service_worker.js`)

Reçoit les données et les envoie à InsForge.

```javascript
import { insforge } from '../lib/insforge-client.js';
import { syncPageData, subscribeToChanges } from '../lib/db-sync.js';

/* ═══════════════════════════════════════════════════
   Service Worker - Data Sync Orchestrator
   ═══════════════════════════════════════════════════ */

let activeSyncChannels = new Map();

// Écouter les messages du content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    
    // Sync des données de page
    if (request.action === 'sync-page-data') {
        handlePageDataSync(request.data, sender.tab)
            .then(() => sendResponse({ success: true }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true; // Async response
    }
    
    // Démarrer l'écoute temps réel
    if (request.action === 'start-realtime') {
        startRealtimeSync(request.userId)
            .then(() => sendResponse({ success: true }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }
    
    // Arrêter l'écoute temps réel
    if (request.action === 'stop-realtime') {
        stopRealtimeSync(request.userId);
        sendResponse({ success: true });
    }
});

async function handlePageDataSync(pageData, tab) {
    try {
        // Vérifier l'authentification
        const { data: session } = await insforge.auth.getSession();
        if (!session.session) {
            throw new Error('User not authenticated');
        }
        
        // Sauvegarder dans InsForge
        const result = await syncPageData(pageData.url, pageData);
        
        // Notifier la popup
        chrome.runtime.sendMessage({
            action: 'sync-complete',
            data: result
        });
        
        // Badge de notification
        chrome.action.setBadgeText({ text: '✓' });
        chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
        setTimeout(() => chrome.action.setBadgeText({ text: '' }), 2000);
        
        return result;
    } catch (error) {
        console.error('Sync error:', error);
        
        // Badge d'erreur
        chrome.action.setBadgeText({ text: '!' });
        chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
        
        throw error;
    }
}

async function startRealtimeSync(userId) {
    if (activeSyncChannels.has(userId)) {
        console.log('Realtime already active for user:', userId);
        return;
    }
    
    subscribeToChanges(userId, (payload) => {
        console.log('Realtime update:', payload);
        
        // Notifier la popup
        chrome.runtime.sendMessage({
            action: 'realtime-update',
            payload: payload
        });
        
        // Notification système (optionnel)
        if (payload.eventType === 'INSERT') {
            chrome.notifications.create({
                type: 'basic',
                iconUrl: 'icons/icon-128.png',
                title: 'Nouvelle donnée synchronisée',
                message: 'Une nouvelle entrée a été ajoutée à votre base de données.'
            });
        }
    });
    
    activeSyncChannels.set(userId, true);
}

function stopRealtimeSync(userId) {
    if (activeSyncChannels.has(userId)) {
        // La fonction unsubscribeFromChanges() est dans db-sync.js
        activeSyncChannels.delete(userId);
    }
}

// Maintenir la connexion active
chrome.alarms.create('heartbeat', { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'heartbeat') {
        const { data } = await insforge.auth.getSession();
        if (data.session) {
            console.log('🟢 Session active');
        } else {
            console.log('🔴 Session expired');
            // Nettoyer les channels actifs
            activeSyncChannels.clear();
        }
    }
});
```

### 3. Popup UI (`popup/main.js`)

Affiche les données synchronisées et gère l'interface.

```javascript
import { fetchUserData } from '../lib/db-sync.js';
import { getSession } from '../lib/auth-manager.js';

/* ═══════════════════════════════════════════════════
   Popup - Real-time Data Display
   ═══════════════════════════════════════════════════ */

const elDataList = document.getElementById('data-list');
const elSyncToggle = document.getElementById('sync-toggle');
const elStatus = document.getElementById('status');

let isRealtimeActive = false;

// Charger les données au démarrage
async function loadData() {
    try {
        const session = await getSession();
        if (!session) {
            elStatus.textContent = '❌ Non connecté';
            return;
        }
        
        const data = await fetchUserData(session.user.id);
        renderData(data);
        elStatus.textContent = `✅ ${data.length} entrées chargées`;
    } catch (error) {
        console.error('Load error:', error);
        elStatus.textContent = '❌ Erreur de chargement';
    }
}

function renderData(data) {
    elDataList.innerHTML = '';
    
    data.forEach(item => {
        const card = document.createElement('div');
        card.className = 'data-card';
        card.innerHTML = `
            <div class="card-header">
                <strong>${item.url || 'Unknown'}</strong>
                <span class="timestamp">${new Date(item.scraped_at).toLocaleString('fr-FR')}</span>
            </div>
            <div class="card-body">
                <p>${JSON.stringify(item.data).slice(0, 100)}...</p>
            </div>
        `;
        elDataList.appendChild(card);
    });
}

// Toggle realtime sync
elSyncToggle.addEventListener('click', async () => {
    const session = await getSession();
    if (!session) {
        alert('Veuillez vous connecter d\'abord');
        return;
    }
    
    isRealtimeActive = !isRealtimeActive;
    
    if (isRealtimeActive) {
        chrome.runtime.sendMessage({
            action: 'start-realtime',
            userId: session.user.id
        });
        elSyncToggle.textContent = '⏸️ Pause Sync';
        elStatus.textContent = '🔄 Synchronisation active';
    } else {
        chrome.runtime.sendMessage({
            action: 'stop-realtime',
            userId: session.user.id
        });
        elSyncToggle.textContent = '▶️ Start Sync';
        elStatus.textContent = '⏸️ Synchronisation en pause';
    }
});

// Écouter les mises à jour du service worker
chrome.runtime.onMessage.addListener((request) => {
    if (request.action === 'realtime-update') {
        console.log('New update received:', request.payload);
        loadData(); // Recharger les données
        
        // Animation de notification
        elDataList.classList.add('flash');
        setTimeout(() => elDataList.classList.remove('flash'), 500);
    }
    
    if (request.action === 'sync-complete') {
        loadData();
    }
});

// Init
loadData();
```

### 4. Styles (`popup/style.css`)

```css
.data-card {
    background: var(--if-surface);
    border: 1px solid var(--if-border);
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 8px;
    transition: all 0.3s ease;
}

.data-card:hover {
    border-color: var(--if-primary);
    transform: translateY(-2px);
}

.card-header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 8px;
}

.timestamp {
    font-size: 11px;
    color: var(--if-text-muted);
}

.flash {
    animation: flashBg 0.5s ease;
}

@keyframes flashBg {
    0%, 100% { background: transparent; }
    50% { background: rgba(99, 102, 241, 0.1); }
}

#sync-toggle {
    background: var(--if-primary);
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 600;
    transition: all 0.3s ease;
}

#sync-toggle:hover {
    background: var(--if-primary-hover);
    transform: translateY(-2px);
}
```

---

## 🗄️ Schema InsForge (SQL)

Créez cette table dans votre projet InsForge :

```sql
-- Table pour stocker les données scrapées
CREATE TABLE scraped_pages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    data JSONB NOT NULL,
    scraped_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour performance
CREATE INDEX idx_scraped_pages_user_id ON scraped_pages(user_id);
CREATE INDEX idx_scraped_pages_url ON scraped_pages(url);

-- Row Level Security (CRITIQUE)
ALTER TABLE scraped_pages ENABLE ROW LEVEL SECURITY;

-- Policy : Les utilisateurs ne voient que leurs données
CREATE POLICY "Users can view own data"
    ON scraped_pages FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own data"
    ON scraped_pages FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own data"
    ON scraped_pages FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own data"
    ON scraped_pages FOR DELETE
    USING (auth.uid() = user_id);
```

---

## ✅ Checklist de Déploiement

- [ ] Créer le projet InsForge
- [ ] Configurer l'authentification OAuth (Google/GitHub)
- [ ] Créer la table `scraped_pages` avec RLS
- [ ] Installer `@insforge/sdk` dans l'extension
- [ ] Configurer le `manifest.json` avec les permissions
- [ ] Tester l'extraction de données sur une page
- [ ] Vérifier la synchronisation en temps réel
- [ ] Tester la déconnexion/reconnexion
- [ ] Optimiser les performances (cache local)

---

**Module créé pour InsForge x Chrome Extension**  
*Real-time Sync · Secure · Scalable*
