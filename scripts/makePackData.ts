/**
 * 单独生成礼包相关数据。
 * 执行方式: yarn makepacks
 */
import fs from 'node:fs';
import { makePackGroups, makePacks, makePackShops } from './tasks/makePacks';

const packs = makePacks();
const packShops = makePackShops(packs);
const packGroups = makePackGroups();

fs.writeFileSync('custom/core/packs.json', JSON.stringify(packs, null, 2), 'utf8');
fs.writeFileSync('custom/core/packShops.json', JSON.stringify(packShops, null, 2), 'utf8');
fs.writeFileSync('custom/core/packGroups.json', JSON.stringify(packGroups, null, 2), 'utf8');

console.log(`✓ custom/core/packs.json (${Object.keys(packs).length} packs)`);
console.log(`✓ custom/core/packShops.json (${Object.keys(packShops).length} shops)`);
console.log(`✓ custom/core/packGroups.json (${Object.keys(packGroups).length} groups)`);
