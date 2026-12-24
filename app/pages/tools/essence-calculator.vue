<template>
  <v-container class="page-container" fluid>
    <v-row>
      <v-col cols="12" lg="6">
        <v-expansion-panels model-value="计算结果">
          <v-expansion-panel value="计算结果">
            <v-expansion-panel-title>{{
              t('page.tools.essenceCalculator.output')
            }}</v-expansion-panel-title>
            <v-expansion-panel-text>
              <template v-if="bestChoices.length > 0">
                <div v-for="(choice, i) in bestChoices" :key="i" class="mb-6">
                  <v-card elevation="2" rounded="lg">
                    <template #image>
                      <v-img
                        :alt="t(choice.battleName)"
                        class="result-card-background-image opacity-30 d-none d-md-block"
                        cover
                        :src="energyAlluviums[choice.battleId]!.imageUrl"
                      />
                    </template>
                    <v-card-item class="bg-info py-3">
                      <v-card-title class="text-h6 font-weight-bold">
                        {{ t('page.tools.essenceCalculator.plan') }} {{ i + 1 }}
                      </v-card-title>
                      <template #append>
                        <v-chip
                          class="font-weight-bold mr-2"
                          color="success"
                          size="small"
                          variant="flat"
                        >
                          {{ choice.matchedSelectedIndices.length }}
                          {{ t('page.tools.essenceCalculator.requirementsMet') }}
                        </v-chip>
                        <v-chip
                          class="font-weight-bold"
                          color="success"
                          size="small"
                          variant="flat"
                        >
                          {{ choice.matchedWeaponIds.length }}
                          {{ t('page.tools.essenceCalculator.weaponsMatched') }}
                        </v-chip>
                      </template>
                    </v-card-item>

                    <v-divider />

                    <v-card-text class="pt-4">
                      <v-row>
                        <!-- Left Column: Configuration -->
                        <v-col cols="12" md="5">
                          <div class="d-flex align-center mb-3">
                            <v-icon
                              class="mr-2"
                              color="primary"
                              icon="mdi-map-marker"
                              size="small"
                            />
                            <span class="text-subtitle-1 font-weight-bold">{{
                              t('page.tools.essenceCalculator.farmLocation')
                            }}</span>
                          </div>

                          <div class="pl-1 mb-6">
                            <v-chip color="info" label variant="outlined">
                              {{ t(choice.battleName) }}
                            </v-chip>
                          </div>

                          <div class="d-flex align-center mb-3">
                            <v-icon class="mr-2" color="primary" icon="mdi-tune" size="small" />
                            <span class="text-subtitle-1 font-weight-bold">{{
                              t('page.tools.essenceCalculator.preEngraveStats')
                            }}</span>
                          </div>

                          <div class="pl-1">
                            <!-- Primary Attributes -->
                            <div class="mb-4">
                              <div class="text-medium-emphasis mb-1">
                                {{ t('page.tools.essenceCalculator.selectAttributeStats') }}
                              </div>
                              <div class="d-flex flex-wrap ga-2">
                                <v-chip
                                  v-for="attr in choice.selectedAttribute"
                                  :key="attr"
                                  color="primary"
                                  label
                                  variant="flat"
                                >
                                  {{ t(attr) }}
                                </v-chip>
                              </div>
                            </div>

                            <!-- Secondary Attribute -->
                            <div v-if="choice.selectedSecondary" class="mb-4">
                              <div class="text-medium-emphasis mb-1">
                                {{ t('page.tools.essenceCalculator.selectSecondaryStats') }}
                              </div>
                              <v-chip color="teal" label variant="flat">
                                {{ t(choice.selectedSecondary) }}
                              </v-chip>
                            </div>

                            <!-- Skill Attribute -->
                            <div v-if="choice.selectedSkill" class="mb-4">
                              <div class="text-medium-emphasis mb-1">
                                {{ t('page.tools.essenceCalculator.selectSkillStats') }}
                              </div>
                              <v-chip color="blue" label variant="flat">
                                {{ t(choice.selectedSkill) }}
                              </v-chip>
                            </div>
                          </div>
                        </v-col>

                        <v-divider class="hidden-sm-and-down" vertical />
                        <v-divider class="hidden-md-and-up my-4" />

                        <!-- Right Column: Results -->
                        <v-col cols="12" md="7">
                          <div class="pl-1">
                            <!-- Satisfied Requirements -->
                            <div class="mb-4">
                              <div class="text-medium-emphasis mb-1">
                                {{ t('page.tools.essenceCalculator.satisfiedRequirements') }}
                              </div>
                              <div class="d-flex flex-wrap ga-2">
                                <div v-for="index in choice.matchedSelectedIndices" :key="index">
                                  <v-tooltip activator="parent" location="bottom">
                                    {{
                                      [
                                        requiredEssenceStats[index]!.attribute
                                          ? t(requiredEssenceStats[index]!.attribute)
                                          : '',
                                        requiredEssenceStats[index]!.secondary
                                          ? t(requiredEssenceStats[index]!.secondary)
                                          : '',
                                        requiredEssenceStats[index]!.skill
                                          ? t(requiredEssenceStats[index]!.skill)
                                          : '',
                                      ]
                                        .filter(Boolean)
                                        .join('、')
                                    }}
                                  </v-tooltip>
                                  <v-card
                                    v-if="requiredEssenceStats[index]!.isCustom"
                                    class="weapon-item"
                                    variant="outlined"
                                  >
                                    <div class="d-flex flex-column justify-center h-100 m-auto">
                                      <div class="text-center font-weight-bold">
                                        #{{ index + 1 }}
                                        {{
                                          getEssenceStatDescription(requiredEssenceStats[index]!)
                                        }}
                                      </div>
                                      <div class="text-center text-no-wrap">
                                        {{
                                          requiredEssenceStats[index]!.attribute
                                            ? t(requiredEssenceStats[index]!.attribute)
                                            : ''
                                        }}
                                      </div>
                                      <div class="text-center text-no-wrap">
                                        {{
                                          requiredEssenceStats[index]!.secondary
                                            ? t(requiredEssenceStats[index]!.secondary)
                                            : ''
                                        }}
                                      </div>
                                      <div class="text-center text-no-wrap">
                                        {{
                                          requiredEssenceStats[index]!.skill
                                            ? t(requiredEssenceStats[index]!.skill)
                                            : ''
                                        }}
                                      </div>
                                    </div>
                                  </v-card>
                                  <ContainerItemIcon
                                    v-else
                                    :char-id="
                                      showCharAvatar
                                        ? weaponToCharId(requiredEssenceStats[index]!.weaponId!)
                                        : undefined
                                    "
                                    class="weapon-item"
                                    :item-id="requiredEssenceStats[index]!.weaponId!"
                                    show-item-name
                                  />
                                </div>
                              </div>
                            </div>

                            <!-- Matched Weapons -->
                            <div>
                              <div class="mb-1 text-medium-emphasis">
                                {{ t('page.tools.essenceCalculator.matchedWeapons') }}
                              </div>
                              <div class="d-flex flex-wrap ga-2">
                                <div
                                  v-for="weaponId in choice.matchedWeaponIds"
                                  :key="weaponId"
                                  class="weapon-icon-wrapper"
                                >
                                  <ContainerItemIcon
                                    :char-id="showCharAvatar ? weaponToCharId(weaponId) : undefined"
                                    class="weapon-item"
                                    :item-id="weaponId"
                                    show-item-name
                                  />
                                  <div
                                    v-if="weapons[weaponId]!.isForesight"
                                    class="weapon-foresight-badge"
                                  >
                                    {{ t('page.tools.essenceCalculator.foresight') }}
                                  </div>
                                  <v-tooltip activator="parent" location="bottom">
                                    {{
                                      [
                                        weapons[weaponId]!.stats.attribute
                                          ? t(weapons[weaponId]!.stats.attribute)
                                          : '',
                                        weapons[weaponId]!.stats.secondary
                                          ? t(weapons[weaponId]!.stats.secondary)
                                          : '',
                                        weapons[weaponId]!.stats.skill
                                          ? t(weapons[weaponId]!.stats.skill)
                                          : '',
                                      ]
                                        .filter(Boolean)
                                        .join('、')
                                    }}
                                  </v-tooltip>
                                </div>
                              </div>
                            </div>
                          </div>
                        </v-col>
                      </v-row>
                    </v-card-text>
                  </v-card>
                </div>

                <!-- 显示更多方案按钮 -->
                <div v-if="hasMoreChoices" class="text-center mt-4">
                  <v-btn
                    color="primary"
                    prepend-icon="mdi-chevron-double-down"
                    variant="tonal"
                    @click="showMoreChoices"
                  >
                    {{
                      t('page.tools.essenceCalculator.showMorePlans', { count: SHOW_MORE_COUNT })
                    }}
                  </v-btn>
                </div>
              </template>
              <template v-else-if="noResultDueToFilter">
                <v-alert border="start" type="warning" variant="tonal">
                  {{ t('page.tools.essenceCalculator.noResultDueToFilter') }}
                </v-alert>
              </template>
              <template v-else>
                <v-alert border="start" type="info" variant="tonal">
                  {{ t('page.tools.essenceCalculator.noValidDemand') }}
                </v-alert>
              </template>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-col>

      <v-col cols="12" lg="6">
        <v-expansion-panels :model-value="['设置', '需求设定']" multiple>
          <!-- 设置 -->
          <v-expansion-panel value="设置">
            <v-expansion-panel-title>{{
              t('page.tools.essenceCalculator.settings')
            }}</v-expansion-panel-title>
            <v-expansion-panel-text>
              <!-- 干员专武开关 -->
              <div class="d-flex align-center mb-6 mt-4 ga-2">
                <v-switch
                  v-model="showCharAvatar"
                  color="primary"
                  density="comfortable"
                  hide-details
                  :label="t('page.tools.essenceCalculator.showCharWeapon')"
                />
                <v-tooltip location="bottom" max-width="300">
                  <template #activator="{ props }">
                    <v-icon v-bind="props" color="text-secondary" size="small">
                      mdi-information-outline
                    </v-icon>
                  </template>
                  <span>{{ t('page.tools.essenceCalculator.charWeaponTooltip') }}</span>
                </v-tooltip>
              </div>

              <!-- 能量淤积点开关 -->
              <div class="d-flex align-center mb-3 mt-4 ga-2">
                <v-icon>mdi-map-marker-multiple</v-icon>
                <h3>{{ t('page.tools.essenceCalculator.battleLocationFilter') }}</h3>
              </div>
              <div class="d-flex flex-wrap ga-2 mb-6">
                <v-chip
                  v-for="(alluvium, battleId) in energyAlluviums"
                  :key="battleId"
                  :color="isBattleEnabled(battleId) ? 'primary' : 'default'"
                  :prepend-icon="isBattleEnabled(battleId) ? 'mdi-check' : 'mdi-close'"
                  variant="flat"
                  @click="toggleBattle(battleId)"
                >
                  {{ t(alluvium.battleName) }}
                </v-chip>
              </div>
              <v-btn prepend-icon="mdi-restore" variant="text" @click="resetPlanner">
                {{ t('page.tools.essenceCalculator.reset') }}
              </v-btn>
              <p v-if="resetFailed" class="text-error" role="alert">
                {{ t('page.tools.essenceCalculator.resetFailed') }}
              </p>
            </v-expansion-panel-text>
          </v-expansion-panel>

          <!-- 需求设定 -->
          <v-expansion-panel value="需求设定">
            <v-expansion-panel-title>{{
              t('page.tools.essenceCalculator.demandSet')
            }}</v-expansion-panel-title>
            <v-expansion-panel-text>
              <p>{{ t('page.tools.essenceCalculator.demandSetDescription') }}</p>
              <div class="mb-8" />
              <v-card
                v-for="(stat, index) in requiredEssenceStats"
                :key="index"
                class="pa-2 my-2"
                elevation="4"
              >
                <v-row align="center">
                  <v-col cols="0" md="1" />
                  <v-col cols="12" md="2">
                    <div>
                      <span class="font-weight-bold mr-4">#{{ index + 1 }}</span
                      ><span>{{ getEssenceStatDescription(stat) }}</span>
                    </div>
                  </v-col>
                  <v-col cols="12" md="2">
                    <v-select
                      v-if="stat.isCustom"
                      v-model="stat.attribute"
                      density="compact"
                      hide-details
                      item-title="title"
                      item-value="value"
                      :items="allAttributeStats.map((attr) => ({ value: attr, title: t(attr) }))"
                      :label="t('page.tools.essenceCalculator.attributeStats')"
                      :list-props="{ density: 'compact' }"
                      variant="outlined"
                    />
                    <v-chip v-else color="primary" variant="flat">
                      {{ stat.attribute ? t(stat.attribute) : '' }}
                    </v-chip>
                  </v-col>
                  <v-col cols="12" md="2">
                    <v-select
                      v-if="stat.isCustom"
                      v-model="stat.secondary"
                      density="compact"
                      hide-details
                      item-title="title"
                      item-value="value"
                      :items="allSecondaryStats.map((sec) => ({ value: sec, title: t(sec) }))"
                      :label="t('page.tools.essenceCalculator.secondaryStats')"
                      :list-props="{ density: 'compact' }"
                      variant="outlined"
                    />
                    <v-chip v-else color="secondary" variant="flat">
                      {{ stat.secondary ? t(stat.secondary) : '' }}
                    </v-chip>
                  </v-col>
                  <v-col cols="12" md="2">
                    <v-select
                      v-if="stat.isCustom"
                      v-model="stat.skill"
                      density="compact"
                      hide-details
                      item-title="title"
                      item-value="value"
                      :items="allSkillStats.map((skill) => ({ value: skill, title: t(skill) }))"
                      :label="t('page.tools.essenceCalculator.skillStats')"
                      :list-props="{ density: 'compact' }"
                      variant="outlined"
                    />
                    <v-chip v-else color="success" variant="flat">
                      {{ stat.skill ? t(stat.skill) : '' }}
                    </v-chip>
                  </v-col>
                  <v-col cols="12" md="3">
                    <v-btn
                      :disabled="index === 0"
                      icon="mdi-chevron-up"
                      variant="text"
                      @click="moveUp(index)"
                    />
                    <v-btn
                      :disabled="index === requiredEssenceStats.length - 1"
                      icon="mdi-chevron-down"
                      variant="text"
                      @click="moveDown(index)"
                    />
                    <v-btn
                      color="error"
                      icon="mdi-delete"
                      variant="text"
                      @click="removeStat(index)"
                    />
                  </v-col>
                </v-row>
              </v-card>
              <div class="mt-8 mb-8">
                <div class="d-flex align-center mb-4 mt-8 ga-2">
                  <v-icon>mdi-pencil</v-icon>
                  <h3>{{ $t('page.tools.essenceCalculator.custom') }}</h3>
                </div>
                <div>
                  <v-btn
                    class="customize-button"
                    prepend-icon="mdi-plus"
                    stacked
                    @click="addStatFromPreset({ ...emptyStat })"
                    >{{ $t('page.tools.essenceCalculator.blank') }}</v-btn
                  >
                </div>
                <div v-for="weaponType in weaponTypes" :key="weaponType">
                  <div class="d-flex align-center mb-4 mt-8 ga-2">
                    <img
                      :alt="weaponType"
                      class="group-icon"
                      :src="getGroupIconUrl(weaponTypeToGroupIconId[weaponType]!)"
                    />
                    <h3>{{ t(weaponType) }}</h3>
                  </div>
                  <div class="weapon-grid">
                    <div
                      v-for="weapon in weaponsByType.get(weaponType)"
                      :key="weapon.weaponId"
                      :aria-pressed="selectedWeaponIds.has(weapon.weaponId)"
                      class="weapon-icon-wrapper weapon-item"
                      role="button"
                      tabindex="0"
                      @click="
                        toggleWeaponPreset({
                          ...weapon.stats,
                          isCustom: false,
                          weaponId: weapon.weaponId,
                        })
                      "
                      @keydown.enter.space.prevent="
                        toggleWeaponPreset({
                          ...weapon.stats,
                          isCustom: false,
                          weaponId: weapon.weaponId,
                        })
                      "
                    >
                      <ContainerItemIcon
                        :char-id="showCharAvatar ? weaponToCharId(weapon.weaponId) : undefined"
                        :item-id="weapon.weaponId"
                        show-item-name
                      />
                      <div v-if="weapon.isForesight" class="weapon-foresight-badge">
                        {{ t('page.tools.essenceCalculator.foresight') }}
                      </div>
                      <div
                        v-if="selectedWeaponIds.has(weapon.weaponId)"
                        class="weapon-selected-overlay"
                      >
                        <v-icon color="white" size="large">mdi-check-circle</v-icon>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-col>
    </v-row>
  </v-container>
</template>

<script lang="ts" setup>
import type { BattleChoice, EssenceStat } from '@/custom/core/weaponEssence';
import { useInterval } from '@vueuse/core';
import { watch } from 'vue';
import {
  allAttributeStats,
  allSecondaryStats,
  allSkillStats,
  emptyStat,
  energyAlluviums,
  restoreDisabledBattles,
  restoreEssenceStats,
  weapons,
  weaponToChars,
  weaponTypes,
  weaponTypeToGroupIconId,
} from '@/custom/core/weaponEssence';
const { t, locale } = useI18n();

usePageSeo({
  title: () => `${t('page.tools.essenceCalculator.title')} - ${t('layout.siteName')}`,
  description: () => t('page.tools.essenceCalculator.demandSetDescription'),
});

function loadSetting<T>(key: string, normalize: (data: unknown) => T, fallback: T) {
  const defaultValue = JSON.stringify(fallback);
  const raw = safeStorage.getItem(key);
  let value = fallback;
  if (raw !== null) {
    try {
      value = normalize(JSON.parse(raw));
    } catch {
      // 保留无法解析的原始存档，直到用户主动更改设置或重置。
    }
  }
  const setting = ref(value);
  watch(
    setting,
    (next) => {
      const serialized = JSON.stringify(next);
      if (serialized === defaultValue) safeStorage.removeItem(key);
      else safeStorage.setItem(key, serialized);
    },
    { deep: true },
  );
  return setting;
}

const showCharAvatar = loadSetting(essenceStorageKeys.avatar, (value) => value !== false, true);
const requiredEssenceStats = loadSetting(essenceStorageKeys.stats, restoreEssenceStats, []);
const disabledBattles = loadSetting(essenceStorageKeys.battles, restoreDisabledBattles, []);
const resetFailed = ref(false);

function resetPlanner() {
  if (!window.confirm(t('page.tools.essenceCalculator.confirmReset'))) return;
  resetFailed.value = !resetEssenceSettings();
  requiredEssenceStats.value = [];
  disabledBattles.value = [];
  showCharAvatar.value = true;
}

/** 全局旋转索引，每 1 秒递增，用于轮流展示干员头像 */
const rotationIndex = useInterval(1000);

/**
 * 获取武器对应的当前展示干员 ID。
 * 若武器有多位推荐干员，则每 1 秒轮换一位。
 */
function weaponToCharId(weaponId: string): string | undefined {
  const charIds = weaponToChars[weaponId];
  if (!charIds || charIds.length === 0) {
    return undefined;
  }
  return charIds[rotationIndex.value % charIds.length];
}

function getGroupIconUrl(iconId: string): string {
  return `https://data.akedata.wiki/public/images/assets/beyond/dynamicassets/gameplay/ui/sprites/wiki/groupicon/${iconId}.png`;
}

/** 已选武器 ID 集合（O(1) 查询） */
const selectedWeaponIds = computed(() => {
  const ids = new Set<string>();
  for (const s of requiredEssenceStats.value) {
    if (!s.isCustom && s.weaponId) ids.add(s.weaponId);
  }
  return ids;
});

function toggleWeaponPreset(stats: EssenceStat) {
  if (!stats.isCustom && stats.weaponId) {
    const index = requiredEssenceStats.value.findIndex(
      (s) => !s.isCustom && s.weaponId === stats.weaponId,
    );
    if (index !== -1) {
      requiredEssenceStats.value.splice(index, 1);
      return;
    }
  }
  requiredEssenceStats.value.push({ ...stats });
}

function addStatFromPreset(stats: EssenceStat) {
  requiredEssenceStats.value.push({ ...stats });
}

function removeStat(index: number) {
  requiredEssenceStats.value.splice(index, 1);
}

function moveUp(index: number) {
  if (index === 0) {
    return;
  }
  const item = requiredEssenceStats.value.splice(index, 1)[0]!;
  requiredEssenceStats.value.splice(index - 1, 0, item);
}

function moveDown(index: number) {
  if (index === requiredEssenceStats.value.length - 1) {
    return;
  }
  const item = requiredEssenceStats.value.splice(index, 1)[0]!;
  requiredEssenceStats.value.splice(index + 1, 0, item);
}

function getEssenceStatDescription(stat: EssenceStat): string {
  if (stat.isCustom) {
    return t('page.tools.essenceCalculator.custom');
  } else {
    return getItemName(stat.weaponId!, locale.value) ?? stat.weaponId!;
  }
}

/** 判断能量淤积点是否开启 */
function isBattleEnabled(battleId: string): boolean {
  return !disabledBattles.value.includes(battleId);
}

/** 切换能量淤积点开关 */
function toggleBattle(battleId: string) {
  const index = disabledBattles.value.indexOf(battleId);
  if (index === -1) {
    disabledBattles.value.push(battleId);
  } else {
    disabledBattles.value.splice(index, 1);
  }
}

// 武器表是静态数据，列表与方案共用一次排序，切换头像时无需重复计算。
const sortedWeapons = Object.values(weapons);
sortedWeapons.sort((a, b) => b.rarity - a.rarity);
const weaponsByType = new Map(
  weaponTypes.map((type) => [type, sortedWeapons.filter((weapon) => weapon.weaponType === type)]),
);

const battleChoices = computed(() => {
  const result: BattleChoice[] = [];
  if (requiredEssenceStats.value.length === 0) return result;
  // 枚举所有能量淤积点
  for (const { battleId, battleName, secondaryStats, skillStats } of Object.values(
    energyAlluviums,
  )) {
    // 枚举基础属性组合
    for (const selectedAttribute of combinations(allAttributeStats, 3)) {
      // 枚举附加属性
      for (const selectedSecondary of secondaryStats) {
        const matchedSelectedIndices: number[] = [];
        const matchedWeaponIds: string[] = [];
        for (const [
          index,
          { attribute, secondary, skill },
        ] of requiredEssenceStats.value.entries()) {
          if (
            attribute &&
            selectedAttribute.includes(attribute) &&
            secondary &&
            selectedSecondary === secondary &&
            skill &&
            skillStats.includes(skill)
          ) {
            matchedSelectedIndices.push(index);
          }
        }
        for (const {
          weaponId,
          stats: { attribute, secondary, skill },
        } of sortedWeapons) {
          if (
            attribute &&
            selectedAttribute.includes(attribute) &&
            secondary &&
            selectedSecondary === secondary &&
            skill &&
            skillStats.includes(skill)
          ) {
            matchedWeaponIds.push(weaponId);
          }
        }
        if (matchedSelectedIndices.length > 0) {
          result.push({
            battleId,
            battleName,
            selectedAttribute,
            selectedSecondary,
            selectedSkill: null,
            matchedSelectedIndices,
            matchedWeaponIds,
          });
        }
      }
      // 枚举技能属性
      for (const selectedSkill of skillStats) {
        const matchedSelectedIndices: number[] = [];
        const matchedWeaponIds: string[] = [];
        for (const [
          index,
          { attribute, secondary, skill },
        ] of requiredEssenceStats.value.entries()) {
          if (
            attribute &&
            selectedAttribute.includes(attribute) &&
            secondary &&
            secondaryStats.includes(secondary) &&
            skill &&
            selectedSkill === skill
          ) {
            matchedSelectedIndices.push(index);
          }
        }
        for (const {
          weaponId,
          stats: { attribute, secondary, skill },
        } of sortedWeapons) {
          if (
            attribute &&
            selectedAttribute.includes(attribute) &&
            secondary &&
            secondaryStats.includes(secondary) &&
            skill &&
            selectedSkill === skill
          ) {
            matchedWeaponIds.push(weaponId);
          }
        }
        if (matchedSelectedIndices.length > 0) {
          result.push({
            battleId,
            battleName,
            selectedAttribute,
            selectedSecondary: null,
            selectedSkill,
            matchedSelectedIndices,
            matchedWeaponIds,
          });
        }
      }
    }
  }
  return result;
});

/** 初始展示方案数 */
const INITIAL_DISPLAY_COUNT = 5;

/** 每次点击增加的方案数 */
const SHOW_MORE_COUNT = 15;

/** 当前展示的方案数 */
const displayCount = ref(INITIAL_DISPLAY_COUNT);

// 需求或开关变化时重置展示方案数，避免性能问题
watch(
  [requiredEssenceStats, disabledBattles],
  () => {
    displayCount.value = INITIAL_DISPLAY_COUNT;
  },
  { deep: true },
);

/** 所有排序后的可行方案（同时按开关过滤） */
const allSortedChoices = computed(() => {
  const result = battleChoices.value.filter(
    ({ battleId, matchedSelectedIndices }) =>
      matchedSelectedIndices.length > 0 && isBattleEnabled(battleId),
  );
  result.sort((a, b) => {
    // First, sort by matchedSelectedIndices.length (descending)
    if (b.matchedSelectedIndices.length !== a.matchedSelectedIndices.length) {
      return b.matchedSelectedIndices.length - a.matchedSelectedIndices.length;
    }
    // Then, sort by matchedWeaponIds.length (descending)
    return b.matchedWeaponIds.length - a.matchedWeaponIds.length;
  });
  return result;
});

/** 当前展示的方案 */
const bestChoices = computed(() => {
  return allSortedChoices.value.slice(0, displayCount.value);
});

/** 是否因过滤选项导致无方案展示（本来有方案，被过滤掉了） */
const noResultDueToFilter = computed(() => {
  return battleChoices.value.length > 0 && bestChoices.value.length === 0;
});

/** 是否还有更多方案可展示 */
const hasMoreChoices = computed(() => {
  return allSortedChoices.value.length > displayCount.value;
});

/** 点击"显示更多方案"时增加展示数量 */
function showMoreChoices() {
  displayCount.value += SHOW_MORE_COUNT;
}
</script>

<style scoped>
.page-container {
  --weapon-icon-size: clamp(2.5rem, 14vw, 5rem);
}

.result-card-background-image {
  mask-image: linear-gradient(40deg, black, transparent 70%);
  -webkit-mask-image: linear-gradient(40deg, black, transparent 70%);
  transform: scale(0.8) translate(-30%, 0);
  transform-origin: bottom left;
}

.group-icon {
  width: 2rem;
  height: 2rem;
}

[data-theme='light'] .group-icon {
  filter: invert(1);
}

[data-theme='dark'] .group-icon {
  filter: none;
}

.customize-button {
  height: var(--weapon-icon-size) !important;
  width: var(--weapon-icon-size) !important;
}

.weapon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, var(--weapon-icon-size));
  gap: calc(var(--weapon-icon-size) / 10);
}

.weapon-item {
  width: var(--weapon-icon-size);
  height: var(--weapon-icon-size);
}

.weapon-icon-wrapper {
  position: relative;
  cursor: pointer;
}

.weapon-foresight-badge {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
  padding: 0 0.25rem;
  border-radius: var(--radius-sm) 0 var(--radius-sm) 0;
  background-color: rgb(var(--v-theme-info));
  color: rgb(var(--v-theme-on-info));
  font-size: 0.625rem;
  font-weight: 600;
  line-height: 1.4;
  pointer-events: none;
}

.weapon-selected-overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  border-radius: var(--radius-sm);
  pointer-events: none;
}
</style>
