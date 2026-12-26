<script setup lang="ts">
import { useEventListener } from '@vueuse/core';
import SHA256 from 'crypto-js/sha256';

const GachaResourceLog = defineAsyncComponent(
  () => import('~/components/tools/GachaResourceLog.vue'),
);
const { t } = useI18n();
const prefix = 'page.tools.activityRewards';
usePageSeo({
  title: () => `${t('menu.activityRewards')} - ${t('layout.siteName')}`,
  description: () => t(`${prefix}.description`),
  robots: 'noindex, nofollow',
});

const passwordHash = '2067733ba1916edda4120338837212edad2432b8837966df778938511156249c';
const storageKey = 'gacha-resource-log:unlocked';
const unlockMarker = SHA256(`${storageKey}:${passwordHash}`).toString();
const password = ref('');
const unlocked = ref(safeStorage.getItem(storageKey) === unlockMarker);
const failed = ref(false);

useEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === null) {
    unlocked.value = safeStorage.getItem(storageKey) === unlockMarker;
    password.value = '';
    failed.value = false;
  }
});

function unlock() {
  unlocked.value = SHA256(password.value).toString() === passwordHash;
  failed.value = !unlocked.value;
  password.value = '';
  if (unlocked.value) safeStorage.setItem(storageKey, unlockMarker);
}

function lock() {
  unlocked.value = false;
  safeStorage.removeItem(storageKey);
}
</script>

<template>
  <div>
    <GachaResourceLog v-if="unlocked" @lock="lock" />
    <div v-else class="locked">
      <v-card class="access" rounded="lg" variant="outlined">
        <header>
          <v-icon color="#f6f32c" icon="mdi-lock-outline" size="26" />
          <h1>{{ t('menu.activityRewards') }}</h1>
        </header>
        <div class="body">
          <form @submit.prevent="unlock">
            <p>{{ t(prefix + '.locked') }}</p>
            <v-text-field
              v-model="password"
              autocomplete="current-password"
              density="comfortable"
              :error-messages="failed ? t(prefix + '.failed') : []"
              :label="t(prefix + '.password')"
              required
              type="password"
              variant="outlined"
              @update:model-value="failed = false"
            />
            <v-btn
              block
              color="#f6f32c"
              :disabled="!password"
              size="large"
              type="submit"
              variant="flat"
            >
              {{ t(prefix + '.unlock') }}
            </v-btn>
          </form>
        </div>
      </v-card>
    </div>
  </div>
</template>

<style scoped>
.locked {
  display: grid;
  place-items: center;
  min-height: 65vh;
  padding: 24px 16px;
}
.access {
  width: min(100%, 420px);
  background: rgb(var(--v-theme-surface));
  border-color: var(--theme-decorative-overlay-strong);
}
header {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #26282c;
  color: white;
  padding: 20px 24px;
}
h1 {
  font-size: 20px;
  line-height: 1.4;
}
.body {
  padding: 24px;
}
p {
  color: var(--theme-text-secondary);
  font-size: 14px;
}
form {
  display: grid;
  gap: 16px;
}
</style>
