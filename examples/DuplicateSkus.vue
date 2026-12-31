<script setup>
import { computed, ref } from 'vue'

// Parsed from fixture 04. The header is on line 1.
const rows = ref([
  { line: 2, item: 'Teapot', sku: '00072' },
  { line: 3, item: 'Breakfast plate', sku: '00072' },
  { line: 4, item: 'Stoneware bowl', sku: '00128' },
])

// This file's matching policy. Keep the original string in the input.
const keyOf = sku => sku.normalize('NFKC').trim().toLowerCase()

const review = computed(() => {
  const counts = new Map()
  for (const row of rows.value) {
    const key = keyOf(row.sku)
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return rows.value.map(row => {
    const count = counts.get(keyOf(row.sku)) ?? 0
    const error = count === 0 ? 'Required' : count > 1 ? 'Duplicate' : ''
    return { row, error }
  })
})

const ready = computed(() => review.value.filter(entry => !entry.error).length)
</script>

<template>
  <main>
    <header>
      <h1>Check product codes</h1>
      <button type="button" @click="rows.reverse()">Reverse order</button>
    </header>
    <p>Change the plate to <code>00073</code>, then <code>00128</code>.</p>
    <p role="status">{{ ready }} of {{ rows.length }} ready</p>
    <label v-for="{ row, error } in review" :key="row.line">
      <span>Line {{ row.line }} · {{ row.item }}</span>
      <input v-model="row.sku" type="text" :aria-invalid="!!error"
        :aria-label="row.item + ' SKU'" :aria-describedby="'issue-' + row.line" />
      <strong :id="'issue-' + row.line">{{ error || 'Ready' }}</strong>
    </label>
  </main>
</template>

<style scoped>
main { max-width: 38rem; margin: 2rem auto; padding: 0 1rem; font: 1rem/1.5 system-ui; }
header, label { display: flex; align-items: center; flex-wrap: wrap; gap: .6rem; }
h1 { margin: 0 auto 0 0; font-size: 1.25rem; overflow-wrap: anywhere; }
label { padding: .8rem 0; border-top: 1px solid #8888; }
span { flex: 1 1 13rem; }
input, button { padding: .4rem; border: 1px solid #888; border-radius: .3rem; }
input, code { font: 1rem monospace; }
input { width: 7rem; max-width: 90%; }
strong { min-width: 5.3rem; font-size: .9rem; }
[aria-invalid="true"] { border: 1px dashed #c55c24; }
</style>
