<script setup lang="ts">
import { formatEur, formatMonthLabel, formatPct, varClass } from '~/utils/format'

type MarketItem = {
  id: number
  name: string
  type: string
  releaseDate: string | null
  cardmarket: string
  price: number
  ev: number | null
  evRatio: number | null
  var1m: number | null
  var3m: number | null
  var6m: number | null
}

const { data } = await useFetch<{
  month: string | null
  marketTrend: {
    totalProducts: number
    avgPrice: number
    avgVar1m: number
    avgVar3m: number
    avgVar6m: number
  } | null
  byType: {
    type: string
    count: number
    avgPrice: number | null
    avgVar1m: number | null
    avgVar3m: number | null
  }[]
  topGainers: MarketItem[]
  topLosers: MarketItem[]
  topEv: MarketItem[]
  rotationTimeline?: {
    key: 'ROTATING_SOON' | 'ACTIVE_STANDARD' | 'LONG_TERM'
    label: string
    sub: string
    horizon: string
    items: {
      id: number
      name: string
      type: string
      releaseDate: string | null
      legalUntil: string
      price: number
      var1m: number | null
      evRatio: number | null
    }[]
  }[]
}>('/api/market/stats')

const { getIcon } = useSetIcons()

const activeTab = ref<'gainers' | 'losers' | 'ev'>('gainers')

const reqUrl = useRequestURL()
const config = useRuntimeConfig()
const siteUrl = computed(() => reqUrl.origin || (config.public.siteUrl as string) || 'https://mtg-stats.aeroliths.fr')

const seoDescription = computed(() => {
  const m = data.value?.month ? `Relevé de ${formatMonthLabel(data.value.month)}. ` : ''
  const count = data.value?.marketTrend?.totalProducts
  const countStr = count ? `Analyse de ${count} boîtes de boosters Magic: The Gathering` : 'Analyse macro-économique du marché des boosters Magic'
  return `${countStr}. ${m}Tendances globales, tops hausses, baisses et ratios EV sur le marché européen.`
})

useSeoMeta({
  title: 'Tendances du marché scellé | MTG Stats',
  ogTitle: 'Tendances du marché scellé | MTG Stats',
  description: () => seoDescription.value,
  ogDescription: () => seoDescription.value,
  ogUrl: () => `${siteUrl.value}/market`,
  ogType: 'website'
})
</script>

<template>
  <section class="hero">
    <h1>Tendances du Marché Scellé</h1>
    <p>
      Analyse macro-économique du marché européen des boîtes de boosters Magic: The Gathering.<span v-if="data?.month"> Relevé de {{ formatMonthLabel(data.month) }}.</span>
    </p>
  </section>

  <!-- CARTES MACRO DU MARCHÉ -->
  <section class="stats">
    <div class="card stat">
      <div class="label"><span>Prix moyen d'une boîte</span><Papicon name="PiggyBank" :size="14" /></div>
      <div class="value" style="color: var(--accent-hover);">{{ formatEur(data?.marketTrend?.avgPrice) }}</div>
      <div class="sub">{{ data?.marketTrend?.totalProducts }} boîtes actives suivies</div>
    </div>
    <div class="card stat">
      <div class="label"><span>Tendance marché (1 mois)</span><Papicon name="Pie" :size="14" /></div>
      <div class="value" :class="varClass(data?.marketTrend?.avgVar1m)">
        {{ formatPct(data?.marketTrend?.avgVar1m) }}
      </div>
      <div class="sub">Variation globale mensuelle</div>
    </div>
    <div class="card stat">
      <div class="label"><span>Tendance marché (3 mois)</span><Papicon name="Calendar" :size="14" /></div>
      <div class="value" :class="varClass(data?.marketTrend?.avgVar3m)">
        {{ formatPct(data?.marketTrend?.avgVar3m) }}
      </div>
      <div class="sub">Variation moyenne trimestrielle</div>
    </div>
    <div class="card stat">
      <div class="label"><span>Tendance marché (6 mois)</span><Papicon name="Clock" :size="14" /></div>
      <div class="value" :class="varClass(data?.marketTrend?.avgVar6m)">
        {{ formatPct(data?.marketTrend?.avgVar6m) }}
      </div>
      <div class="sub">Variation sur 6 mois</div>
    </div>
  </section>

  <!-- PERFORMANCE PAR TYPE DE BOÎTE -->
  <div class="card" style="margin-bottom: 24px;">
    <h3 class="card-title" style="margin-bottom: 16px;">
      <Papicon name="Archive" :size="18" color="var(--accent-hover)" />
      <span>Performance par catégorie de booster</span>
    </h3>
    <div class="cat-perf-grid">
      <div
        v-for="cat in data?.byType ?? []"
        :key="cat.type"
        class="cat-perf-card"
      >
        <div class="cat-perf-top">
          <span class="badge" :class="`badge-${cat.type.toLowerCase()}`">{{ cat.type }}</span>
          <span class="muted" style="font-size: 0.75rem;">{{ cat.count }} boîtes</span>
        </div>
        <div class="cat-price">
          {{ formatEur(cat.avgPrice) }}
          <span class="cat-price-unit">(moy.)</span>
        </div>
        <div class="cat-metric-row">
          <span class="muted">1 mois :</span>
          <span class="tag-var" :class="varClass(cat.avgVar1m)">{{ formatPct(cat.avgVar1m) }}</span>
        </div>
        <div class="cat-metric-row" style="margin-top: 4px;">
          <span class="muted">3 mois :</span>
          <span class="tag-var" :class="varClass(cat.avgVar3m)">{{ formatPct(cat.avgVar3m) }}</span>
        </div>
      </div>
    </div>
  </div>

  <!-- PALMARÈS TOP 10 (MOVERS & SHAKERS) -->
  <div class="card">
    <div class="section-head" style="margin-bottom: 16px;">
      <h3 class="card-title">
        <Papicon name="Crown" :size="18" color="#f5a623" />
        <span>Palmarès du mois (Top 10)</span>
      </h3>
      <div class="chips">
        <button
          class="chip"
          :class="{ active: activeTab === 'gainers' }"
          @click="activeTab = 'gainers'"
        >
          <Papicon name="ArrowRightUp" :size="15" />
          <span>Plus fortes hausses</span>
        </button>
        <button
          class="chip"
          :class="{ active: activeTab === 'losers' }"
          @click="activeTab = 'losers'"
        >
          <Papicon name="ArrowRightDown" :size="15" />
          <span>Plus fortes baisses</span>
        </button>
        <button
          class="chip"
          :class="{ active: activeTab === 'ev' }"
          @click="activeTab = 'ev'"
        >
          <Papicon name="Coefficient" :size="15" />
          <span>Meilleures opportunités EV</span>
        </button>
      </div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th style="width: 40px; text-align: center;">#</th>
            <th>Édition</th>
            <th>Type</th>
            <th class="num">Prix actuel</th>
            <th class="num">EV estimée</th>
            <th class="num">Ratio EV/Prix</th>
            <th class="num">1 mois</th>
            <th class="num">3 mois</th>
            <th style="width: 110px; text-align: center;">Détails</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(item, index) in (activeTab === 'gainers' ? data?.topGainers : activeTab === 'losers' ? data?.topLosers : data?.topEv) ?? []"
            :key="item.id"
          >
            <td style="text-align: center; font-weight: 700; color: var(--muted); font-size: 0.85rem;">
              {{ index + 1 }}
            </td>
            <td class="name-cell">
              <div class="name-with-icon">
                <img
                  v-if="getIcon(item.name)?.icon"
                  :src="getIcon(item.name)!.icon"
                  :alt="getIcon(item.name)!.code"
                  class="set-icon"
                />
                <NuxtLink class="name" :to="`/products/${item.id}`">{{ item.name }}</NuxtLink>
              </div>
            </td>
            <td>
              <span class="badge" :class="`badge-${item.type.toLowerCase()}`">{{ item.type }}</span>
            </td>
            <td class="num" style="font-weight: 700;">{{ formatEur(item.price) }}</td>
            <td class="num ev-val">{{ formatEur(item.ev) }}</td>
            <td class="num">
              <span
                v-if="item.evRatio != null"
                class="tag-var"
                :class="item.evRatio >= 100 ? 'up' : 'muted'"
              >
                {{ item.evRatio }} %
              </span>
              <span v-else class="muted">-</span>
            </td>
            <td class="num">
              <span class="tag-var" :class="varClass(item.var1m)">{{ formatPct(item.var1m) }}</span>
            </td>
            <td class="num">
              <span class="tag-var" :class="varClass(item.var3m)">{{ formatPct(item.var3m) }}</span>
            </td>
            <td style="text-align: center;">
              <NuxtLink :to="`/products/${item.id}`" class="btn ghost" style="padding: 4px 10px; font-size: 0.78rem;">
                Voir
              </NuxtLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <!-- CHRONOLOGIE & RADAR DE ROTATION STANDARD -->
  <section v-if="data?.rotationTimeline?.length" class="card" style="margin-top: 24px;">
    <div class="card-head">
      <div>
        <h3 class="card-title" style="margin-bottom: 4px;">
          <span class="icon-box icon-box-sm">
            <Papicon name="Calendar" :size="16" />
          </span>
          <span>Chronologie &amp; Radar de Rotation Standard</span>
        </h3>
        <p class="muted" style="margin: 0; font-size: 0.85rem;">
          Suivez le cycle de vie des boîtes légales en Standard et repérez les extensions proches de leur sortie du format.
        </p>
      </div>
      <NuxtLink to="/boxes" class="btn ghost" style="font-size: 0.8rem; padding: 6px 12px;">
        <span>Filtrer par ère dans le catalogue</span>
        <Papicon name="ArrowRight" :size="14" />
      </NuxtLink>
    </div>

    <div class="rotation-grid">
      <div
        v-for="group in data.rotationTimeline"
        :key="group.key"
        class="rotation-column"
        :class="`rot-${group.key.toLowerCase()}`"
      >
        <div class="rotation-col-header">
          <div class="rotation-col-top">
            <span class="rotation-col-title">{{ group.label }}</span>
            <span class="badge rotation-horizon-badge">Horizon {{ group.horizon }}</span>
          </div>
          <p class="muted" style="margin: 0; font-size: 0.76rem; line-height: 1.4;">{{ group.sub }}</p>
        </div>

        <div class="rotation-items-list">
          <NuxtLink
            v-for="it in group.items"
            :key="it.id"
            :to="`/products/${it.id}`"
            class="rotation-item-row"
          >
            <div class="rotation-item-left">
              <img
                v-if="getIcon(it.name)?.icon"
                :src="getIcon(it.name)!.icon"
                :alt="getIcon(it.name)!.code"
                class="set-icon"
              />
              <div style="min-width: 0; flex: 1;">
                <div class="rotation-item-name" :title="it.name">{{ it.name }}</div>
                <div class="rotation-item-meta">
                  <span class="badge badge-sm" :class="`badge-${it.type.toLowerCase()}`">
                    {{ it.type }}
                  </span>
                  <span v-if="it.releaseDate" class="muted" style="font-size: 0.7rem;">
                    {{ new Date(it.releaseDate).getFullYear() }}
                  </span>
                </div>
              </div>
            </div>
            <div style="text-align: right; flex-shrink: 0;">
              <div class="rotation-item-price">
                {{ formatEur(it.price) }}
              </div>
              <span
                v-if="it.var1m != null"
                class="tag-var"
                :class="varClass(it.var1m)"
                style="font-size: 0.68rem; padding: 1px 5px;"
              >
                {{ formatPct(it.var1m) }}
              </span>
            </div>
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cat-perf-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.cat-perf-card {
  background: var(--surface-inset);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 15px;
}

.cat-perf-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.cat-price {
  font-family: var(--font-mono);
  font-size: 1.3rem;
  font-weight: 700;
  margin-bottom: 8px;
}

.cat-price-unit {
  font-family: var(--font-sans);
  font-size: 0.74rem;
  color: var(--muted);
  font-weight: 400;
}

.cat-metric-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
}

.rotation-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 14px;
}

.rotation-column {
  background: var(--surface-inset);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.rotation-column.rot-rotating_soon {
  border-top: 3px solid #f59e0b;
}

.rotation-column.rot-active_standard {
  border-top: 3px solid var(--accent);
}

.rotation-column.rot-long_term {
  border-top: 3px solid var(--up);
}

.rotation-col-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.rotation-col-title {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.95rem;
}

.rotation-horizon-badge {
  background: rgba(255, 255, 255, 0.05);
  color: var(--text);
  font-size: 0.68rem;
}

.rotation-items-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rotation-item-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--card);
  border: 1px solid transparent;
  color: var(--text);
  text-decoration: none;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.rotation-item-row:hover {
  border-color: var(--border-strong);
  background: var(--accent-soft);
}

.rotation-item-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.rotation-item-name {
  font-size: 0.83rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rotation-item-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}

.rotation-item-price {
  font-family: var(--font-mono);
  font-weight: 700;
  font-size: 0.9rem;
}
</style>
