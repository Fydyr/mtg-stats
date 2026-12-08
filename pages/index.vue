<script setup lang="ts">
import {
  computeValidEvRatio,
  formatEur,
  formatMonthLabel,
  formatPct,
  varClass
} from '~/utils/format'

type Item = {
  id: number
  name: string
  category: 'BOOSTER_BOX' | 'SINGLE_BOOSTER' | 'PRECON_DECK'
  type: string
  deckType?: 'COMMANDER' | 'CHALLENGER' | 'STARTER' | 'OTHER' | null
  releaseDate: string | null
  cardmarket: string
  imageUrl?: string | null
  price: number | null
  ev: number | null
  previous: number | null
  var1m: number | null
  var3m: number | null
  var6m: number | null
  evRatio?: number | null
}

const { data } = await useFetch<{ month: string | null; items: Item[] }>('/api/products')
const { getIcon } = useSetIcons()

const items = computed(() => {
  return (data.value?.items ?? [])
    .filter((i) => i.price != null && i.price > 0 && (i.var1m == null || i.var1m > -95))
    .map((i) => ({
      ...i,
      category: (i.category || 'BOOSTER_BOX') as 'BOOSTER_BOX' | 'SINGLE_BOOSTER' | 'PRECON_DECK',
      evRatio: computeValidEvRatio(i.ev, i.price, i.releaseDate)
    }))
})

const counts = computed(() => {
  const c = { BOOSTER_BOX: 0, SINGLE_BOOSTER: 0, PRECON_DECK: 0, TOTAL: 0 }
  for (const i of items.value) {
    if (c[i.category] != null) c[i.category]++
    c.TOTAL++
  }
  return c
})

const withVar = computed(() => items.value.filter((i) => i.var1m != null && i.var1m > -95 && i.price != null && i.price > 0))
const avgVar = computed(() =>
  withVar.value.length ? withVar.value.reduce((s, i) => s + i.var1m!, 0) / withVar.value.length : null
)

const topGainer = computed(() => [...withVar.value].sort((a, b) => b.var1m! - a.var1m!)[0])
const topDrop = computed(() => [...withVar.value].sort((a, b) => a.var1m! - b.var1m!)[0])

const withEv = computed(() => items.value.filter((i) => i.evRatio != null && i.category === 'BOOSTER_BOX'))
const topEv = computed(() => [...withEv.value].sort((a, b) => b.evRatio! - a.evRatio!)[0])

const activeHighlightCategory = ref<'ALL' | 'BOOSTER_BOX' | 'SINGLE_BOOSTER' | 'PRECON_DECK'>('ALL')

function pickBalancedTop5(
  pool: Item[],
  compareFn: (a: Item, b: Item) => number,
  includeDecks = true
): Item[] {
  if (activeHighlightCategory.value !== 'ALL') {
    return pool
      .filter((i) => i.category === activeHighlightCategory.value)
      .sort(compareFn)
      .slice(0, 5)
  }

  const byCategory: Record<Item['category'], Item[]> = {
    BOOSTER_BOX: pool.filter((i) => i.category === 'BOOSTER_BOX').sort(compareFn),
    SINGLE_BOOSTER: pool.filter((i) => i.category === 'SINGLE_BOOSTER').sort(compareFn),
    PRECON_DECK: includeDecks ? pool.filter((i) => i.category === 'PRECON_DECK').sort(compareFn) : []
  }

  const picked = new Map<number, Item>()
  const pick = (item?: Item) => {
    if (item && !picked.has(item.id)) picked.set(item.id, item)
  }

  const rounds = includeDecks ? 2 : 3
  for (let idx = 0; idx < rounds; idx++) {
    pick(byCategory.BOOSTER_BOX[idx])
    pick(byCategory.SINGLE_BOOSTER[idx])
    if (includeDecks) pick(byCategory.PRECON_DECK[idx])
  }

  if (picked.size < 5) {
    for (const item of [...pool].sort(compareFn)) {
      pick(item)
      if (picked.size >= 5) break
    }
  }

  return Array.from(picked.values()).sort(compareFn).slice(0, 5)
}

const top5Gainers = computed(() =>
  pickBalancedTop5(withVar.value, (a, b) => b.var1m! - a.var1m!, true)
)

const top5Losers = computed(() =>
  pickBalancedTop5(
    withVar.value.filter((i) => i.var1m! < 0),
    (a, b) => a.var1m! - b.var1m!,
    true
  )
)

const evHeaderTitle = computed(() => {
  if (activeHighlightCategory.value === 'SINGLE_BOOSTER') return "Boosters rentables à l'ouverture"
  if (activeHighlightCategory.value === 'PRECON_DECK') return "Decks rentables à l'ouverture"
  if (activeHighlightCategory.value === 'BOOSTER_BOX') return "Boîtes rentables à l'ouverture"
  return "Scellés rentables à l'ouverture"
})

const top5EvOpportunities = computed(() =>
  pickBalancedTop5(
    items.value.filter((i) => i.evRatio != null && i.evRatio >= 100),
    (a, b) => b.evRatio! - a.evRatio!,
    false
  )
)

const reqUrl = useRequestURL()
const config = useRuntimeConfig()
const siteUrl = computed(() => reqUrl.origin || (config.public.siteUrl as string) || 'https://mtg-stats.aeroliths.fr')

useSeoMeta({
  title: 'MTG Stats : cote et prix des scellés Magic: The Gathering',
  ogTitle: 'MTG Stats : cote et prix des scellés Magic: The Gathering',
  description: 'Suivi mensuel et observatoire de la cote des boîtes de boosters, boosters individuels et decks préconstruits Magic: The Gathering.',
  ogDescription: 'Suivi mensuel et observatoire de la cote des boîtes de boosters, boosters individuels et decks préconstruits Magic: The Gathering.',
  ogUrl: () => `${siteUrl.value}/`,
  ogType: 'website'
})
</script>

<template>
  <div class="home-page">
    <!-- HERO PRINCIPAL -->
    <section class="hero">
      <div class="hero-meta">
        <Papicon name="Calendar" :size="14" />
        <span v-if="data?.month">Relevé mensuel · {{ formatMonthLabel(data.month) }}</span>
        <span v-else>Marché scellé européen</span>
      </div>
      <h1>Cote &amp; cours des produits scellés Magic</h1>
      <p>
        Suivez l'évolution mensuelle des prix, consultez l'Expected Value (EV) et comparez les boîtes de boosters,
        boosters unitaires et decks préconstruits sur Cardmarket.
      </p>
    </section>

    <!-- STATS MACRO -->
    <section class="stats">
      <div class="card stat">
        <div class="label">
          <span>Produits indexés</span>
          <Papicon name="Archive" :size="16" color="var(--accent-bright)" />
        </div>
        <div class="value">{{ counts.TOTAL }}</div>
        <div class="sub">{{ counts.BOOSTER_BOX }} boîtes · {{ counts.SINGLE_BOOSTER }} boosters · {{ counts.PRECON_DECK }} decks</div>
      </div>
      <div class="card stat">
        <div class="label">
          <span>Variation moyenne (1 mois)</span>
          <Papicon name="Pie" :size="16" color="var(--muted)" />
        </div>
        <div class="value" :class="varClass(avgVar)">{{ formatPct(avgVar) }}</div>
        <div class="sub">{{ withVar.length }} produits avec historique</div>
      </div>
      <NuxtLink :to="topGainer ? `/products/${topGainer.id}` : '#'" class="card stat stat-link">
        <div class="label">
          <span>Plus forte hausse</span>
          <Papicon name="ArrowRightUp" :size="16" color="var(--up)" />
        </div>
        <div class="value up">{{ formatPct(topGainer?.var1m) }}</div>
        <div class="sub">
          {{ topGainer?.name ?? '-' }}
          <span v-if="topGainer">· {{ topGainer.category === 'PRECON_DECK' ? 'Deck' : topGainer.category === 'SINGLE_BOOSTER' ? 'Booster' : 'Boîte' }}</span>
        </div>
      </NuxtLink>
      <NuxtLink :to="topDrop ? `/products/${topDrop.id}` : '#'" class="card stat stat-link">
        <div class="label">
          <span>Plus forte baisse</span>
          <Papicon name="ArrowRightDown" :size="16" color="var(--down)" />
        </div>
        <div class="value down">{{ formatPct(topDrop?.var1m) }}</div>
        <div class="sub">
          {{ topDrop?.name ?? '-' }}
          <span v-if="topDrop">· {{ topDrop.category === 'PRECON_DECK' ? 'Deck' : topDrop.category === 'SINGLE_BOOSTER' ? 'Booster' : 'Boîte' }}</span>
        </div>
      </NuxtLink>
      <NuxtLink :to="topEv ? `/products/${topEv.id}` : '#'" class="card stat stat-link">
        <div class="label">
          <span>Meilleur ratio EV (Boîte)</span>
          <Papicon name="Coefficient" :size="16" color="var(--accent-bright)" />
        </div>
        <div class="value ev-val">{{ topEv?.evRatio != null ? `${topEv.evRatio} %` : '-' }}</div>
        <div class="sub">{{ topEv?.name ?? '-' }}</div>
      </NuxtLink>
    </section>

    <!-- RÉPERTOIRE DES 3 CATÉGORIES -->
    <section>
      <h2 class="section-title">Explorer par catégorie</h2>
      <div class="category-strip">
        <NuxtLink to="/boxes" class="category-row">
          <div class="category-row-top">
            <span class="icon-box icon-box-sm">
              <Papicon name="Archive" :size="16" />
            </span>
            <span class="category-count">{{ counts.BOOSTER_BOX }} boîtes</span>
          </div>
          <h3>Boîtes &amp; Bundles</h3>
          <p>Draft, Set, Play, Collector et Bundles avec suivi des prix, EV et courbes mensuelles.</p>
          <span class="category-action">
            <span>Consulter les boîtes</span>
            <Papicon name="ArrowRight" :size="15" />
          </span>
        </NuxtLink>

        <NuxtLink to="/boosters" class="category-row">
          <div class="category-row-top">
            <span class="icon-box icon-box-sm purple">
              <Papicon name="Card" :size="16" />
            </span>
            <span class="category-count">{{ counts.SINGLE_BOOSTER }} boosters</span>
          </div>
          <h3>Boosters individuels</h3>
          <p>Cotes des paquets à l'unité et comparaison directe avec le coût par booster en boîte.</p>
          <span class="category-action">
            <span>Consulter les boosters</span>
            <Papicon name="ArrowRight" :size="15" />
          </span>
        </NuxtLink>

        <NuxtLink to="/decks" class="category-row">
          <div class="category-row-top">
            <span class="icon-box icon-box-sm amber">
              <Papicon name="Crown" :size="16" />
            </span>
            <span class="category-count">{{ counts.PRECON_DECK }} decks</span>
          </div>
          <h3>Decks préconstruits</h3>
          <p>Commander, Challenger Decks, Kits d'initiation et decks prêts à jouer scellés.</p>
          <span class="category-action">
            <span>Consulter les decks</span>
            <Papicon name="ArrowRight" :size="15" />
          </span>
        </NuxtLink>
      </div>
    </section>

    <!-- EN-TETE DE LA SECTION TENDANCES AVEC FILTRE PAR CATEGORIE -->
    <div class="section-head">
      <div>
        <h2 class="section-title" style="margin: 0;">Tendances du marché</h2>
        <p class="muted" style="margin: 4px 0 0; font-size: 0.85rem;">
          Les plus fortes variations du mois sur les boîtes, boosters individuels et decks préconstruits.
        </p>
      </div>
      <div class="chips">
        <button
          class="chip"
          :class="{ active: activeHighlightCategory === 'ALL' }"
          @click="activeHighlightCategory = 'ALL'"
        >
          <Papicon name="Grid" :size="15" />
          <span>Tous les scellés</span>
        </button>
        <button
          class="chip"
          :class="{ active: activeHighlightCategory === 'BOOSTER_BOX' }"
          @click="activeHighlightCategory = 'BOOSTER_BOX'"
        >
          <Papicon name="Archive" :size="15" />
          <span>Boîtes</span>
        </button>
        <button
          class="chip"
          :class="{ active: activeHighlightCategory === 'SINGLE_BOOSTER' }"
          @click="activeHighlightCategory = 'SINGLE_BOOSTER'"
        >
          <Papicon name="Card" :size="15" />
          <span>Boosters</span>
        </button>
        <button
          class="chip"
          :class="{ active: activeHighlightCategory === 'PRECON_DECK' }"
          @click="activeHighlightCategory = 'PRECON_DECK'"
        >
          <Papicon name="Crown" :size="15" />
          <span>Decks</span>
        </button>
      </div>
    </div>

    <!-- BLOCS DES TOPS : TOP HAUSSES, TOP BAISSES & OPPORTUNITÉS EV -->
    <section class="highlights-grid">
      <!-- TOP HAUSSES -->
      <div class="card highlight-card">
        <div class="highlight-header">
          <h3 class="highlight-title">
            <span class="icon-box icon-box-sm up">
              <Papicon name="ArrowRightUp" :size="16" />
            </span>
            <span>Plus fortes hausses</span>
          </h3>
          <span class="muted" style="font-size:0.8rem;">1 mois</span>
        </div>
        <div class="mini-list">
          <div v-for="item in top5Gainers" :key="item.id" class="mini-row">
            <div class="mini-row-info">
              <img
                v-if="item.imageUrl"
                :src="item.imageUrl"
                :alt="item.name"
                class="mini-row-thumb"
                loading="lazy"
              />
              <img
                v-else-if="getIcon(item.name)?.icon"
                :src="getIcon(item.name)!.icon"
                :alt="getIcon(item.name)!.code"
                class="set-icon"
                loading="lazy"
              />
              <div>
                <NuxtLink :to="`/products/${item.id}`" class="mini-row-title">{{ item.name }}</NuxtLink>
                <div class="mini-row-badges">
                  <span v-if="item.category === 'PRECON_DECK'" class="badge badge-sm badge-deck">
                    <Papicon name="Crown" :size="11" />
                    <span>{{ item.deckType || 'Deck' }}</span>
                  </span>
                  <span v-else-if="item.category === 'SINGLE_BOOSTER'" class="badge badge-sm badge-booster">
                    <Papicon name="Card" :size="11" />
                    <span>Booster</span>
                  </span>
                  <span v-else class="badge badge-sm badge-box">
                    <Papicon name="Archive" :size="11" />
                    <span>Boîte {{ item.type }}</span>
                  </span>
                </div>
              </div>
            </div>
            <div class="mini-row-numbers">
              <span class="price-val">{{ formatEur(item.price) }}</span>
              <span class="tag-var up">{{ formatPct(item.var1m) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- TOP BAISSES -->
      <div class="card highlight-card">
        <div class="highlight-header">
          <h3 class="highlight-title">
            <span class="icon-box icon-box-sm down">
              <Papicon name="ArrowRightDown" :size="16" />
            </span>
            <span>Plus fortes baisses</span>
          </h3>
          <span class="muted" style="font-size:0.8rem;">1 mois</span>
        </div>
        <div class="mini-list">
          <div v-for="item in top5Losers" :key="item.id" class="mini-row">
            <div class="mini-row-info">
              <img
                v-if="item.imageUrl"
                :src="item.imageUrl"
                :alt="item.name"
                class="mini-row-thumb"
                loading="lazy"
              />
              <img
                v-else-if="getIcon(item.name)?.icon"
                :src="getIcon(item.name)!.icon"
                :alt="getIcon(item.name)!.code"
                class="set-icon"
                loading="lazy"
              />
              <div>
                <NuxtLink :to="`/products/${item.id}`" class="mini-row-title">{{ item.name }}</NuxtLink>
                <div class="mini-row-badges">
                  <span v-if="item.category === 'PRECON_DECK'" class="badge badge-sm badge-deck">
                    <Papicon name="Crown" :size="11" />
                    <span>{{ item.deckType || 'Deck' }}</span>
                  </span>
                  <span v-else-if="item.category === 'SINGLE_BOOSTER'" class="badge badge-sm badge-booster">
                    <Papicon name="Card" :size="11" />
                    <span>Booster</span>
                  </span>
                  <span v-else class="badge badge-sm badge-box">
                    <Papicon name="Archive" :size="11" />
                    <span>Boîte {{ item.type }}</span>
                  </span>
                </div>
              </div>
            </div>
            <div class="mini-row-numbers">
              <span class="price-val">{{ formatEur(item.price) }}</span>
              <span class="tag-var down">{{ formatPct(item.var1m) }}</span>
            </div>
          </div>
          <div v-if="!top5Losers.length" class="empty-state">
            Aucune baisse enregistrée
          </div>
        </div>
      </div>

      <!-- OPPORTUNITÉS EV > PRIX -->
      <div class="card highlight-card">
        <div class="highlight-header">
          <h3 class="highlight-title">
            <span class="icon-box icon-box-sm">
              <Papicon name="PiggyBank" :size="16" />
            </span>
            <span>{{ evHeaderTitle }}</span>
          </h3>
          <span class="badge badge-ev-up">EV &gt; Prix</span>
        </div>
        <div class="mini-list">
          <div v-for="item in top5EvOpportunities" :key="item.id" class="mini-row">
            <div class="mini-row-info">
              <img
                v-if="item.imageUrl"
                :src="item.imageUrl"
                :alt="item.name"
                class="mini-row-thumb"
                loading="lazy"
              />
              <img
                v-else-if="getIcon(item.name)?.icon"
                :src="getIcon(item.name)!.icon"
                :alt="getIcon(item.name)!.code"
                class="set-icon"
                loading="lazy"
              />
              <div>
                <NuxtLink :to="`/products/${item.id}`" class="mini-row-title">{{ item.name }}</NuxtLink>
                <div class="mini-row-badges">
                  <span v-if="item.category === 'PRECON_DECK'" class="badge badge-sm badge-deck">
                    <Papicon name="Crown" :size="11" />
                    <span>{{ item.deckType || 'Deck' }}</span>
                  </span>
                  <span v-else-if="item.category === 'SINGLE_BOOSTER'" class="badge badge-sm badge-booster">
                    <Papicon name="Card" :size="11" />
                    <span>Booster</span>
                  </span>
                  <span v-else class="badge badge-sm badge-box">
                    <Papicon name="Archive" :size="11" />
                    <span>Boîte {{ item.type }}</span>
                  </span>
                </div>
              </div>
            </div>
            <div class="mini-row-numbers">
              <span class="price-val">{{ formatEur(item.price) }}</span>
              <span class="tag-var up" :title="`EV : ${formatEur(item.ev)}`">{{ item.evRatio }} %</span>
            </div>
          </div>
          <div v-if="!top5EvOpportunities.length" class="empty-state" style="line-height: 1.4;">
            <template v-if="activeHighlightCategory === 'PRECON_DECK'">
              Les decks préconstruits ont un contenu fixe sans tirage aléatoire. L'EV s'applique aux boîtes et boosters.
            </template>
            <template v-else-if="activeHighlightCategory === 'SINGLE_BOOSTER'">
              Aucun booster individuel avec EV &gt; Prix ce mois-ci
            </template>
            <template v-else-if="activeHighlightCategory === 'BOOSTER_BOX'">
              Aucune boîte avec EV &gt; Prix ce mois-ci
            </template>
            <template v-else>
              Aucun scellé avec EV &gt; Prix ce mois-ci
            </template>
          </div>
        </div>
      </div>
    </section>

    <!-- BANNIÈRE TENDANCES MARCHÉ -->
    <section class="market-cta card">
      <div class="market-cta-content">
        <div class="market-cta-left">
          <div class="icon-box">
            <Papicon name="Pie" :size="20" />
          </div>
          <div>
            <h3 style="margin: 0 0 4px 0; font-size: 1.12rem;">Indices du marché &amp; rotation Standard</h3>
            <p class="muted" style="margin: 0; font-size: 0.88rem; line-height: 1.5;">
              Indices par type de booster, Top 10 mensuel et chronologie de rotation Standard.
            </p>
          </div>
        </div>
        <NuxtLink to="/market" class="btn ghost" style="white-space: nowrap;">
          <span>Voir les Tendances Marché</span>
          <Papicon name="ArrowRight" :size="15" />
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-page {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.section-title {
  font-size: 1.3rem;
  font-weight: 700;
  margin: 0 0 14px 0;
  letter-spacing: -0.02em;
}

.category-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 820px) {
  .category-strip {
    grid-template-columns: 1fr;
  }
}

.category-row {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-decoration: none;
  color: var(--text);
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.category-row:hover {
  background: var(--card-hover);
  border-color: var(--border-strong);
}

.category-row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.category-count {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--muted);
}

.category-row h3 {
  font-size: 1.08rem;
  margin: 4px 0 0;
}

.category-row p {
  margin: 0;
  color: var(--muted);
  font-size: 0.84rem;
  line-height: 1.45;
  flex: 1;
}

.category-action {
  margin-top: 6px;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--accent-bright);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.highlights-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
  gap: 16px;
}

.highlight-card {
  padding: 18px 20px;
}

.highlight-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.highlight-title {
  margin: 0;
  font-size: 1.06rem;
  display: inline-flex;
  align-items: center;
  gap: 9px;
}

.mini-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mini-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.045);
}

.mini-row:last-child {
  border-bottom: none;
}

.mini-row-info {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.mini-row-thumb {
  width: 30px;
  height: 30px;
  object-fit: contain;
  border-radius: 4px;
  flex-shrink: 0;
}

.mini-row-title {
  font-weight: 600;
  font-size: 0.88rem;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 200px;
  display: block;
}

.mini-row-title:hover {
  color: var(--accent-bright);
}

.mini-row-badges {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}

.mini-row-numbers {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.market-cta {
  padding: 18px 22px;
}

.market-cta-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
}

.market-cta-left {
  display: flex;
  align-items: center;
  gap: 14px;
}
</style>
