<script setup>
defineProps({
  type: {
    type: String,
    default: 'blocks',
  },
  size: {
    type: [Number, String],
    default: 80,
  },
})
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="toy-art"
    aria-hidden="true"
  >
    <ellipse cx="60" cy="107" rx="34" ry="5" fill="rgba(28, 25, 23, 0.08)" />

    <template v-if="type === 'blocks'">
      <rect x="20" y="64" width="37" height="37" rx="8" fill="#BD3F4D" />
      <rect x="20" y="64" width="37" height="11" rx="8" fill="rgba(255,255,255,0.14)" />
      <rect x="26" y="70" width="25" height="25" rx="5" fill="#D96874" />
      <text x="38.5" y="88.5" text-anchor="middle" fill="#FFF9F3" font-size="14" font-weight="700">A</text>

      <rect x="63" y="64" width="37" height="37" rx="8" fill="#276F89" />
      <rect x="63" y="64" width="37" height="11" rx="8" fill="rgba(255,255,255,0.14)" />
      <rect x="69" y="70" width="25" height="25" rx="5" fill="#668095" />
      <text x="81.5" y="88.5" text-anchor="middle" fill="#FFF9F3" font-size="14" font-weight="700">B</text>

      <rect x="41.5" y="25" width="37" height="37" rx="8" fill="#95540F" />
      <rect x="41.5" y="25" width="37" height="11" rx="8" fill="rgba(255,255,255,0.16)" />
      <rect x="47.5" y="31" width="25" height="25" rx="5" fill="#D4AA6E" />
      <text x="60" y="49.5" text-anchor="middle" fill="#FFF9F3" font-size="14" font-weight="700">C</text>

      <path d="M60 8 L75 25 H45 Z" fill="#1F7A5A" />
      <path d="M60 8 L67 25 H45 Z" fill="rgba(255,255,255,0.14)" />
    </template>

    <template v-else-if="type === 'robot'">
      <line x1="60" y1="14" x2="60" y2="26" stroke="#4F475C" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="60" cy="12" r="5" fill="#BD3F4D" />
      <circle cx="58.5" cy="10.5" r="1.8" fill="rgba(255,255,255,0.45)" />
      <rect x="33" y="25" width="54" height="33" rx="11" fill="#465D71" />
      <rect x="33" y="25" width="54" height="10" rx="9" fill="rgba(255,255,255,0.12)" />
      <circle cx="48" cy="41.5" r="6" fill="#FFF4EB" />
      <circle cx="72" cy="41.5" r="6" fill="#FFF4EB" />
      <circle cx="48.5" cy="41.5" r="2.4" fill="#25202E" />
      <circle cx="72.5" cy="41.5" r="2.4" fill="#25202E" />
      <rect x="27" y="61" width="66" height="39" rx="12" fill="#5E778D" />
      <rect x="27" y="61" width="66" height="9" rx="9" fill="rgba(255,255,255,0.12)" />
      <rect x="41" y="71" width="38" height="19" rx="6" fill="#FFF9F3" />
      <circle cx="50" cy="80.5" r="3.6" fill="#1F7A5A" />
      <circle cx="60" cy="80.5" r="3.6" fill="#95540F" />
      <circle cx="70" cy="80.5" r="3.6" fill="#BD3F4D" />
      <rect x="15" y="65" width="10" height="27" rx="5" fill="#6F6678" />
      <rect x="95" y="65" width="10" height="27" rx="5" fill="#6F6678" />
      <rect x="39" y="100" width="15" height="9" rx="4.5" fill="#25202E" />
      <rect x="66" y="100" width="15" height="9" rx="4.5" fill="#25202E" />
    </template>

    <template v-else-if="type === 'bear'">
      <circle cx="33" cy="33" r="14" fill="#A67B5B" />
      <circle cx="87" cy="33" r="14" fill="#A67B5B" />
      <circle cx="33" cy="33" r="8" fill="#EFE4D6" />
      <circle cx="87" cy="33" r="8" fill="#EFE4D6" />
      <circle cx="60" cy="53" r="29" fill="#B88E6D" />
      <ellipse cx="52" cy="38" rx="11" ry="6" fill="rgba(255,255,255,0.15)" transform="rotate(-15 52 38)" />
      <ellipse cx="60" cy="62" rx="14" ry="11" fill="#FFF4EB" />
      <circle cx="48" cy="48" r="3.2" fill="#25202E" />
      <circle cx="72" cy="48" r="3.2" fill="#25202E" />
      <circle cx="49" cy="47" r="1" fill="#fff" />
      <circle cx="73" cy="47" r="1" fill="#fff" />
      <ellipse cx="60" cy="58" rx="4.8" ry="3.2" fill="#4A3222" />
      <path d="M54 65 Q60 70 66 65" stroke="#4A3222" stroke-width="2.2" stroke-linecap="round" fill="none" />
      <ellipse cx="60" cy="92" rx="26" ry="17" fill="#A67B5B" />
      <ellipse cx="60" cy="93" rx="14" ry="10.5" fill="#FFF4EB" />
      <path d="M51 76 L69 85 L69 76 L51 85 Z" fill="#BD3F4D" />
    </template>

    <template v-else-if="type === 'rccar'">
      <path d="M22 68 L34 43 L83 43 L99 68 Z" fill="#A84B35" />
      <path d="M38 47 L48 33 L74 33 L82 47 Z" fill="#E7ECF0" />
      <path d="M48 33 L58 33 L50 47 L42 47 Z" fill="rgba(255,255,255,0.5)" />
      <rect x="16" y="65" width="88" height="22" rx="11" fill="#8C3D2B" />
      <rect x="24" y="68" width="60" height="4" rx="2" fill="rgba(255,255,255,0.2)" />
      <rect x="92" y="69" width="10" height="8" rx="3" fill="#E8CFA0" />
      <circle cx="36" cy="89" r="15" fill="#25202E" />
      <circle cx="36" cy="89" r="7.5" fill="#D6D3D1" />
      <circle cx="36" cy="89" r="3" fill="#4F475C" />
      <circle cx="84" cy="89" r="15" fill="#25202E" />
      <circle cx="84" cy="89" r="7.5" fill="#D6D3D1" />
      <circle cx="84" cy="89" r="3" fill="#4F475C" />
      <line x1="28" y1="43" x2="22" y2="19" stroke="#4F475C" stroke-width="3" stroke-linecap="round" />
      <circle cx="22" cy="17" r="4" fill="#95540F" />
    </template>

    <template v-else-if="type === 'boardgame'">
      <rect x="16" y="25" width="88" height="72" rx="10" fill="#5D516E" />
      <rect x="24" y="33" width="72" height="56" rx="7" fill="#FFF9F3" />
      <rect x="28" y="38" width="20" height="20" rx="4" fill="#BD3F4D" />
      <rect x="50" y="38" width="20" height="20" rx="4" fill="#95540F" />
      <rect x="72" y="38" width="20" height="20" rx="4" fill="#1F7A5A" />
      <rect x="28" y="64" width="20" height="20" rx="4" fill="#276F89" />
      <rect x="50" y="64" width="20" height="20" rx="4" fill="#9E6E7B" />
      <rect x="72" y="64" width="20" height="20" rx="4" fill="#6F8C9B" />
      <rect x="64" y="15" width="29" height="29" rx="6" fill="#FFF9F3" stroke="#D6D0C6" stroke-width="1.8" />
      <circle cx="72.5" cy="23.5" r="2.4" fill="#25202E" />
      <circle cx="84.5" cy="23.5" r="2.4" fill="#25202E" />
      <circle cx="78.5" cy="29.5" r="2.4" fill="#25202E" />
      <circle cx="72.5" cy="35.5" r="2.4" fill="#25202E" />
      <circle cx="84.5" cy="35.5" r="2.4" fill="#25202E" />
    </template>

    <template v-else-if="type === 'rocket'">
      <path d="M60 11 C41 31 37 61 41 84 L79 84 C83 61 79 31 60 11 Z" fill="#FFF9F3" stroke="#D6D0C6" stroke-width="2" />
      <path d="M60 11 C50 23 46 33 45 39 L75 39 C74 33 70 23 60 11 Z" fill="#BD3F4D" />
      <path d="M60 11 C54 20 51 28 50 39 L60 39 Z" fill="rgba(255,255,255,0.18)" />
      <circle cx="60" cy="56" r="11.5" fill="#465D71" stroke="#DCE3EA" stroke-width="3" />
      <circle cx="56.5" cy="52.5" r="3" fill="rgba(255,255,255,0.3)" />
      <path d="M41 66 L23 88 L41 84 Z" fill="#BD3F4D" />
      <path d="M79 66 L97 88 L79 84 Z" fill="#823928" />
      <path d="M48 84 L72 84 L60 107 Z" fill="#95540F" />
      <path d="M53 84 L67 84 L60 98 Z" fill="#EFE0B9" />
    </template>

    <template v-else-if="type === 'puzzle'">
      <path d="M22 24 H56 V38 C63 38 63 50 56 50 V60 H42 C42 53 32 53 32 60 H22 V24 Z" fill="#1F7A5A" />
      <path d="M56 24 H94 V60 H80 C80 67 70 67 70 60 H56 V50 C63 50 63 38 56 38 V24 Z" fill="#276F89" />
      <path d="M22 60 H32 C32 53 42 53 42 60 H56 V74 C49 74 49 84 56 84 V96 H22 V60 Z" fill="#95540F" />
      <path d="M56 60 H70 C70 67 80 67 80 60 H94 V96 H56 V84 C49 84 49 74 56 74 V60 Z" fill="#BD3F4D" />
      <rect x="26" y="28" width="18" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
      <rect x="64" y="28" width="22" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
    </template>

    <template v-else-if="type === 'dollhouse'">
      <polygon points="60,15 17,48 103,48" fill="#9E6E7B" />
      <polygon points="60,15 17,48 60,48" fill="rgba(255,255,255,0.12)" />
      <rect x="24" y="48" width="72" height="54" rx="5" fill="#FAF6F2" stroke="#E2D5CF" stroke-width="2" />
      <rect x="34" y="56" width="18" height="16" rx="3" fill="#E3EAEF" stroke="#B7929B" stroke-width="1.8" />
      <rect x="68" y="56" width="18" height="16" rx="3" fill="#E3EAEF" stroke="#B7929B" stroke-width="1.8" />
      <rect x="50" y="76" width="20" height="26" rx="10" fill="#BD3F4D" />
      <circle cx="65" cy="90" r="2" fill="#EFE0B9" />
      <circle cx="60" cy="34" r="6" fill="#EFE0B9" />
    </template>

    <template v-else-if="type === 'dino'">
      <path d="M36 96 L36 62 C36 40 52 24 72 24 H88 C95 24 98 32 92 38 H74 L74 46 H86 C90 46 90 52 84 52 H68 V74 C68 84 62 96 52 96 H36 Z" fill="#1F7A5A" />
      <path d="M36 74 L18 90 L38 92 Z" fill="#466456" />
      <rect x="44" y="92" width="10" height="13" rx="3.5" fill="#1F7A5A" />
      <rect x="60" y="92" width="10" height="13" rx="3.5" fill="#1F7A5A" />
      <circle cx="76" cy="31" r="3" fill="#FFF9F3" />
      <circle cx="77" cy="31" r="1.4" fill="#25202E" />
      <polygon points="44,36 48,25 54,32" fill="#95540F" />
      <polygon points="36,48 38,37 44,44" fill="#95540F" />
    </template>

    <template v-else-if="type === 'train'">
      <rect x="16" y="94" width="88" height="6" rx="3" fill="#4F475C" />
      <rect x="26" y="42" width="14" height="20" rx="3" fill="#25202E" />
      <circle cx="33" cy="32" r="5" fill="#D6D3D1" />
      <circle cx="40" cy="23" r="6" fill="#E7E5E4" />
      <rect x="20" y="56" width="54" height="30" rx="6" fill="#BD3F4D" />
      <rect x="20" y="56" width="54" height="8" rx="4" fill="rgba(255,255,255,0.16)" />
      <rect x="68" y="38" width="32" height="48" rx="6" fill="#465D71" />
      <rect x="74" y="46" width="18" height="14" rx="3" fill="#E3EAEF" />
      <circle cx="34" cy="88" r="10" fill="#25202E" />
      <circle cx="34" cy="88" r="4" fill="#95540F" />
      <circle cx="58" cy="88" r="10" fill="#25202E" />
      <circle cx="58" cy="88" r="4" fill="#95540F" />
      <circle cx="86" cy="88" r="10" fill="#25202E" />
      <circle cx="86" cy="88" r="4" fill="#95540F" />
    </template>

    <template v-else-if="type === 'drone'">
      <line x1="30" y1="50" x2="90" y2="50" stroke="#4F475C" stroke-width="4" stroke-linecap="round" />
      <line x1="60" y1="50" x2="60" y2="65" stroke="#4F475C" stroke-width="4" stroke-linecap="round" />
      <circle cx="30" cy="50" r="8" fill="#BD3F4D" />
      <circle cx="90" cy="50" r="8" fill="#BD3F4D" />
      <circle cx="60" cy="50" r="8" fill="#95540F" />
      <rect x="45" y="60" width="30" height="18" rx="8" fill="#25202E" />
      <circle cx="60" cy="69" r="4" fill="#1F7A5A" />
      <rect x="12" y="45" width="18" height="3" rx="1.5" fill="#6F6678" transform="rotate(-18 21 46.5)" />
      <rect x="90" y="45" width="18" height="3" rx="1.5" fill="#6F6678" transform="rotate(18 99 46.5)" />
      <rect x="52" y="78" width="16" height="4" rx="2" fill="#276F89" />
    </template>

    <template v-else-if="type === 'kitchen'">
      <rect x="20" y="29" width="80" height="72" rx="10" fill="#B87A72" />
      <rect x="26" y="35" width="68" height="24" rx="6" fill="#FAF6F2" />
      <rect x="26" y="63" width="68" height="32" rx="6" fill="#F2EAE4" />
      <circle cx="42" cy="76" r="9" fill="#25202E" />
      <circle cx="42" cy="76" r="5" fill="#95540F" />
      <rect x="60" y="68" width="28" height="23" rx="5" fill="#FFF9F3" stroke="#D8C8C3" stroke-width="1.8" />
      <path d="M36 51 H52 L49 59 H39 Z" fill="#6F6678" />
      <rect x="62" y="47" width="20" height="10" rx="3" fill="#95540F" />
    </template>

    <template v-else>
      <ellipse cx="30" cy="36" rx="16" ry="5" fill="#CBD5E1" />
      <ellipse cx="90" cy="36" rx="16" ry="5" fill="#CBD5E1" />
      <ellipse cx="30" cy="84" rx="16" ry="5" fill="#CBD5E1" />
      <ellipse cx="90" cy="84" rx="16" ry="5" fill="#CBD5E1" />
      <line x1="30" y1="36" x2="90" y2="84" stroke="#276F89" stroke-width="5.5" stroke-linecap="round" />
      <line x1="90" y1="36" x2="30" y2="84" stroke="#276F89" stroke-width="5.5" stroke-linecap="round" />
      <rect x="44" y="44" width="32" height="32" rx="10" fill="#25202E" />
      <circle cx="60" cy="60" r="8" fill="#6F8C9B" stroke="#FFF9F3" stroke-width="2.5" />
      <circle cx="30" cy="36" r="4" fill="#25202E" />
      <circle cx="90" cy="36" r="4" fill="#25202E" />
      <circle cx="30" cy="84" r="4" fill="#25202E" />
      <circle cx="90" cy="84" r="4" fill="#25202E" />
    </template>
  </svg>
</template>

<style scoped>
.toy-art {
  display: inline-block;
  flex-shrink: 0;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
</style>
