// 문장·아이콘 모음 (SVG). 병종 문장은 색과 바깥 모양이 모두 달라서 색을 구분하기 어려워도 알아볼 수 있습니다.
window.PLIcons = (function () {
  const K = "#1c1410"; // 먹선
  const o = `stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  const t = `stroke="${K}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;

  // ===== 병종 문장 (64x64) =====
  const crest = {
    infantry: `
      <circle cx="32" cy="32" r="27" fill="#a9521f" ${o}/><circle cx="32" cy="32" r="21" fill="#e88a3c"/>
      <path d="M14 24a21 21 0 0 1 36 0c-10-5-26-5-36 0z" fill="#f8b46a"/>
      <circle cx="32" cy="32" r="21" fill="none" stroke="#7a3512" stroke-width="1.6" stroke-dasharray="2 6"/>
      <g transform="rotate(42 32 32)"><path d="M32 4l5 7v27H27V11z" fill="#f4f1e8" ${o}/><path d="M32 9v28h5V11z" fill="#b9c0c4"/>
      <path d="M20 38h24v5H20z" fill="#ffcf5c" ${t}/><path d="M29.500 43h5v10h-5z" fill="#6b3b1c" ${t}/><circle cx="32" cy="56" r="3.600" fill="#ffcf5c" ${t}/></g>`,
    knight: `
      <path d="M32 4c8 5 16 6 24 6 1 24-6 40-24 50C14 50 7 34 8 10c8 0 16-1 24-6z" fill="#1c4f9e" ${o}/>
      <path d="M32 10c6 4 12 5 18 5 0 19-5 31-18 39z" fill="#2f73d0"/><path d="M32 10c-6 4-12 5-18 5 0 19 5 31 18 39z" fill="#4b93ee"/>
      <path d="M32 14l4.500 11.500L48 30l-11.500 4.500L32 48l-4.500-13.500L16 30l11.500-4.500z" fill="#fdfaf0" ${t}/>
      <path d="M32 14v34l4.500-13.500L48 30l-11.500-4.500z" fill="#cfdcec"/>`,
    archer: `
      <path d="M32 3l24 14.500v29L32 61 8 46.500v-29z" fill="#1f6b3a" ${o}/><path d="M32 9.500l18.500 11v23L32 54.500 13.500 43.500v-23z" fill="#3aa65a"/>
      <path d="M32 9.500l18.500 11v5L32 15.500l-18.500 10v-5z" fill="#74d287"/>
      <g transform="rotate(-45 32 32)"><path d="M24 12c18 6 18 34 0 40" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/>
      <path d="M24 12c18 6 18 34 0 40" fill="none" stroke="#f0b65a" stroke-width="4" stroke-linecap="round"/><path d="M24 12v40" stroke="#fff6dc" stroke-width="1.800"/>
      <path d="M13 32h36" stroke="${K}" stroke-width="6"/><path d="M13 32h36" stroke="#fff6dc" stroke-width="2.600"/>
      <path d="M57 32l-12-6 2.500 6-2.500 6z" fill="#fff" ${t}/><path d="M18 32l-6-5H7l4 5-4 5h5z" fill="#ff7a5c" ${t}/></g>`,
    berserk: `
      <path d="M32 2l8 9 12-3 1 12 9 7-7 9 4 12-12 2-5 10-10-6-10 6-5-10-12-2 4-12-7-9 9-7 1-12 12 3z" fill="#8f1717" ${o}/>
      <path d="M32 9l6 7 9-2 1 9 7 5-6 7 3 9-9 1.500-4 7.500-7-4.500-7 4.500-4-7.500L12 44l3-9-6-7 7-5 1-9 9 2z" fill="#e23c30"/>
      <g transform="rotate(35 32 32)"><path d="M29.500 10h5v46h-5z" fill="#7a451f" ${t}/>
      <path d="M29.500 14C22 8 15 8 12 11c-3 8-2 16 1 21 5 1 12-2 16.500-7z" fill="#f4efe4" ${o}/><path d="M34.500 14c7.500-6 14.500-6 17.500-3 3 8 2 16-1 21-5 1-12-2-16.500-7z" fill="#c9c6bf" ${o}/>
      <path d="M12 11c-3 8-2 16 1 21l3-1c-3-5-3-13-1-19z" fill="#fff"/></g>`,
    mage: `
      <path d="M32 2l28 30-28 30L4 32z" fill="#4a1f8c" ${o}/><path d="M32 9.500L53 32 32 54.500 11 32z" fill="#7d43d1"/><path d="M32 9.500L53 32H11z" fill="#a673f0"/>
      <circle cx="32" cy="32" r="14.500" fill="#d9b8ff" ${o}/><path d="M20 28a13 13 0 0 1 24 0c-7-4-17-4-24 0z" fill="#fff" opacity=".85"/>
      <path d="M35 17L22 34h8l-3 14 15-19h-9z" fill="#ffe066" ${t}/>`,
    healer: `
      <path d="M32 1l5 10 9-6 1 11 11-1-5 10 10 5-10 6 5 10-11-1-1 11-9-6-5 11-5-11-9 6-1-11-11 1 5-10-10-6 10-5-5-10 11 1 1-11 9 6z" fill="#e8b32c" ${o}/>
      <circle cx="32" cy="31.500" r="17" fill="#fffaf0" ${o}/><path d="M17 28a15.500 15.500 0 0 1 30 0c-9-4-21-4-30 0z" fill="#fff"/>
      <path d="M32 44C22 37 20 32 22 27.500c2-4 8-4 10 .5 2-4.500 8-4.500 10-.5 2 4.500 0 9.500-10 16.500z" fill="#35b978" ${t}/><path d="M30.300 27h3.400v3.600h3.600V34h-3.600v3.600h-3.400V34h-3.600v-3.400h3.600z" fill="#fff"/>`
  };

  // ===== 화면 단추용 단색 아이콘 (24x24) =====
  const ui = {
    pause: `<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>`,
    play: `<path d="M7 4l13 8-13 8z"/>`,
    fast: `<path d="M3 5l8.500 7L3 19zM12 5l9 7-9 7z"/>`,
    gear: `<path d="M10.300 2h3.400l.6 2.700 2 .9 2.400-1.500 2.400 2.400-1.500 2.400.9 2 2.700.6v3.400l-2.700.6-.9 2 1.500 2.400-2.400 2.400-2.400-1.500-2 .9-.6 2.700h-3.400l-.6-2.700-2-.9-2.400 1.500-2.400-2.400 1.500-2.400-.9-2L.8 14.900v-3.400l2.700-.6.9-2-1.500-2.400 2.400-2.400 2.400 1.500 2-.9zM12 8.300a3.700 3.700 0 1 0 0 7.400 3.700 3.700 0 0 0 0-7.400z" fill-rule="evenodd"/>`,
    sound: `<path d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16 8.500a5 5 0 0 1 0 7M18.500 5.500a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>`,
    mute: `<path d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>`,
    book: `<path d="M12 5C9 3 5.500 3 2 4v15c3.500-1 7-1 10 1 3-2 6.500-2 10-1V4c-3.500-1-7-1-10 1zm-1 12.200c-2.300-1-4.700-1.200-7-.8V5.700c2.500-.5 5-.2 7 1zm9-.8c-2.300-.4-4.700-.2-7 .8V6.700c2-1.200 4.500-1.500 7-1z" fill-rule="evenodd"/>`,
    home: `<path d="M12 3l10 8.500h-3V21h-5v-6h-4v6H5v-9.500H2z"/>`,
    retry: `<path d="M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l6-4.500L12 1z"/>`,
    lock: `<path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm3 0h4V7a2 2 0 0 0-4 0z" fill-rule="evenodd"/>`,
    check: `<path d="M9.500 19.500L2.500 12l3-3 4 4.200L18.500 4l3 3z"/>`,
    full: `<path d="M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z"/>`,
    flag: `<path d="M5 2h2v20H5zM8 3h12l-3 5 3 5H8z"/>`,
    music: `<path d="M9 4l11-2v13.500a3.200 3.200 0 1 1-2.400-3V6.500L11.400 7.700v9.800A3.200 3.200 0 1 1 9 14.500z"/>`,
    close: `<path d="M5 2.500l7 7 7-7L21.500 5l-7 7 7 7-2.500 2.500-7-7-7 7L2.500 19l7-7-7-7z"/>`,
    heart: `<path d="M12 21C3 14.500 1 10.500 2.500 6.500 4 3 9.500 2.500 12 7c2.500-4.500 8-4 9.500-.5C23 10.500 21 14.500 12 21z"/>`,
    bolt: `<path d="M14 1L4 14h7l-2 9 11-14h-7z"/>`,
    sword: `<path d="M20 2l2 0v2L11 15.500 8.500 13zM6 11.500l6.500 6.500-1.500 1.500-2-2L5 22l-3-3 4.500-4-2-2z"/>`,
    shield: `<path d="M12 2c3 2 6 2.500 9 2.500C21.500 14 19 19 12 22.500 5 19 2.500 14 3 4.500 6 4.500 9 4 12 2z"/>`,
    bow: `<path d="M5 2c14 2 16 12 17 17l-2.500 1C18 14 14 8 5 5zM3 19L14.500 7.500l2 2L5 21l-3 1z"/>`
  };

  // ===== 지도·보상용 그림 아이콘 (48x48) =====
  const art = {
    battle: `<g transform="rotate(45 24 24)"><path d="M24 2l4 6v24h-8V8z" fill="#f4f1e8" ${o}/><path d="M15 32h18v4H15z" fill="#f0b030" ${t}/><path d="M22 36h4v9h-4z" fill="#7a451f" ${t}/></g><g transform="rotate(-45 24 24)"><path d="M24 2l4 6v24h-8V8z" fill="#d3d8da" ${o}/><path d="M15 32h18v4H15z" fill="#f0b030" ${t}/><path d="M22 36h4v9h-4z" fill="#7a451f" ${t}/></g>`,
    elite: `<path d="M24 4c12 0 18 8 18 17 0 6-3 9-6 11v7H12v-7c-3-2-6-5-6-11C6 12 12 4 24 4z" fill="#f2ead6" ${o}/><path d="M10 13l-5-10 11 5zM38 13l5-10-11 5z" fill="#a52a22" ${o}/><circle cx="16.500" cy="22" r="4.800" fill="#a52a22" ${t}/><circle cx="31.500" cy="22" r="4.800" fill="#a52a22" ${t}/><path d="M24 26l-3 5h6zM18 39v-5M24 39v-5M30 39v-5" fill="${K}" ${t}/>`,
    camp: `<path d="M7 38l30 7M41 38L11 45" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M7 38l30 7M41 38L11 45" stroke="#8a4d22" stroke-width="4" stroke-linecap="round"/><path d="M24 3c2 8 13 13 13 24 0 8-6 12-13 12s-13-4-13-12c0-6 4-9 6-13 1 3 2 4 4 5 0-6 0-11 3-16z" fill="#ec5a26" ${o}/><path d="M24 20c1 5 7 7 7 12s-4 6-7 6-7-2-7-6 5-6 7-12z" fill="#ffd04a"/>`,
    forge: `<path d="M5 18h9v-4h29c0 7-6 10-12 11v6h5v8H14v-8h5v-6C11 25 6 23 5 18z" fill="#5d6f7c" ${o}/><path d="M14 14h29c-1 3-2 5-4 6H14z" fill="#93a7b3"/><g transform="rotate(-28 30 9)"><path d="M28 7h16v4H28z" fill="#8a4d22" ${t}/><path d="M20 2h9v14h-9z" fill="#e0e4e6" ${t}/></g>`,
    shop: `<path d="M17 13c-9 6-13 14-13 21 0 8 8 11 20 11s20-3 20-11c0-7-4-15-13-21z" fill="#c98534" ${o}/><path d="M16 4h16l-3 9H19z" fill="#e8ae5c" ${o}/><path d="M16 13h16" stroke="#8f1717" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="29" r="9" fill="#ffd04a" ${t}/><path d="M24 23l1.800 4.200 4.200 1.800-4.200 1.800L24 35l-1.800-4.200L18 29l4.200-1.800z" fill="#a9621a"/>`,
    boss: `<path d="M5 14l10 9 9-17 9 17 10-9-4 25H9z" fill="#f0b030" ${o}/><path d="M9 33h30l-1 6H10z" fill="#a9621a" ${t}/><circle cx="24" cy="27" r="4" fill="#a52a22" ${t}/><circle cx="5" cy="13" r="3" fill="#fff0b0" ${t}/><circle cx="43" cy="13" r="3" fill="#fff0b0" ${t}/><circle cx="24" cy="5" r="3" fill="#fff0b0" ${t}/>`,
    gold: `<circle cx="24" cy="24" r="20" fill="#c67c15" ${o}/><circle cx="24" cy="22.500" r="16" fill="#ffd04a"/><path d="M24 10l3.500 8.500L36 22l-8.500 3.500L24 34l-3.500-8.500L12 22l8.500-3.500z" fill="#c67c15"/>`,
    life: `<path d="M24 43C7 31 3 23 6 14 9 6 20 5 24 14 28 5 39 6 42 14c3 9-1 17-18 29z" fill="#d43a37" ${o}/><path d="M11 15c2-4 6-4 8-2" fill="none" stroke="#ffb0a0" stroke-width="3" stroke-linecap="round"/>`,
    blade: `<g transform="rotate(40 24 24)"><path d="M24 1l6 9v25H18V10z" fill="#eef3f5" ${o}/><path d="M24 4l6 7v24h-6z" fill="#9fc3d6"/><path d="M12 35h24v4H12z" fill="#f0b030" ${t}/><path d="M22 39h4v7h-4z" fill="#7a451f" ${t}/></g>`,
    dew: `<path d="M24 3c4 10 14 17 14 27a14 14 0 0 1-28 0C10 20 20 13 24 3z" fill="#3cb48a" ${o}/><path d="M16 30c0 5 3 8 7 9" fill="none" stroke="#c8ffe4" stroke-width="3" stroke-linecap="round"/><path d="M24 17c-7 4-6 12 0 16 6-4 7-12 0-16z" fill="#a7f0c4"/>`,
    amp: `<path d="M12 6h24v7H12zM12 36h24v7H12z" fill="#c67c15" ${o}/><path d="M15 13h18l-3 11 3 12H15l3-12z" fill="#7fd3ee" ${o}/><path d="M27 14l-9 11h6l-3 10 10-13h-6z" fill="#ffe066" ${t}/>`,
    bible: `<path d="M8 6h30v34H12c-3 0-4 2-4 4z" fill="#f0e2bd" ${o}/><path d="M8 6h27v31H12c-3 0-4 2-4 4z" fill="#e8b32c" ${o}/><path d="M20 12h4v6h6v4h-6v10h-4V22h-6v-4h6z" fill="#fff" ${t}/>`,
    drum: `<path d="M6 16v18c0 5 8 9 18 9s18-4 18-9V16z" fill="#a52a22" ${o}/><ellipse cx="24" cy="16" rx="18" ry="8" fill="#f4e6c4" ${o}/><path d="M6 20l9 21 9-17 9 17 9-21" fill="none" stroke="#ffd04a" stroke-width="2.200"/><path d="M8 3l14 11M41 2L28 14" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M8 3l14 11M41 2L28 14" stroke="#e8ae5c" stroke-width="2.200" stroke-linecap="round"/>`,
    permit: `<path d="M9 7h26c4 0 5 3 5 6v3h-6v22c0 4-3 5-5 5H9c3 0 4-2 4-5V13c0-4-2-6-4-6z" fill="#f2e2b8" ${o}/><path d="M18 17h11M18 23h11M18 29h7" stroke="#8a6a3a" stroke-width="2.400" stroke-linecap="round"/><circle cx="31" cy="36" r="6" fill="#c0302a" ${t}/>`,
    kshield: `<path d="M24 3c6 4 12 4 18 4 1 18-5 30-18 38C11 37 5 25 6 7c6 0 12 0 18-4z" fill="#2f73d0" ${o}/><path d="M24 9v29c9-6 13-14 13-26-4 0-9-1-13-3z" fill="#1c4f9e"/><path d="M21 13h6v7h7v6h-7v10h-6V26h-7v-6h7z" fill="#fdfaf0" ${t}/>`,
    obsidian: `<path d="M20 3l12 7 6 16-10 19-13-3-7-17z" fill="#372a52" ${o}/><path d="M20 3l4 17-9 22-7-17zM24 20l14 6-10 19z" fill="#6a4fa0"/><path d="M24 20l8-10" stroke="#d9c2ff" stroke-width="2.200"/><path d="M36 36l3 4 5 1-4 3 0 4" fill="none" stroke="#ff8a3a" stroke-width="2.600" stroke-linecap="round"/>`,
    potion: `<path d="M19 4h10v5l-1 6c8 3 12 9 12 16 0 9-7 13-16 13S8 40 8 31c0-7 4-13 12-16l-1-6z" fill="#dff3f0" ${o}/><path d="M11 28c7-3 12 3 26-1 2 12-5 15-13 15S10 38 11 28z" fill="#35b978"/><path d="M18 3h12v5H18z" fill="#8a4d22" ${t}/><circle cx="19" cy="34" r="2.500" fill="#c8ffe4"/>`,
    castle: `<path d="M5 44V16h6v5h5v-5h4V9l4-5 4 5v7h4v5h5v-5h6v28z" fill="#8fa3ae" ${o}/><path d="M24 44H5V16h6v5h5v-5h4V9l4-5z" fill="#b9c9d1"/><path d="M19 44v-9a5 5 0 0 1 10 0v9z" fill="${K}"/><path d="M24 4v-3" ${t}/>`,
    calendar: `<path d="M5 9h38v34H5z" fill="#f6ecd2" ${o}/><path d="M5 9h38v9H5z" fill="#c0302a" ${o}/><path d="M14 4v9M34 4v9" stroke="${K}" stroke-width="4" stroke-linecap="round"/><path d="M24 21l2.600 6 6.400.6-4.800 4.300 1.400 6.300L24 35l-5.600 3.200 1.400-6.300-4.800-4.300 6.400-.6z" fill="#f0b030" ${t}/>`,
    puzzle: `<path d="M6 14h11c-3-9 11-9 8 0h11v11c9-3 9 11 0 8v11H6z" fill="#7d43d1" ${o}/><path d="M6 14h11c-3-9 11-9 8 0h11v5H11v25H6z" fill="#a673f0"/>`,
    helm: `<path d="M8 22C8 10 15 5 24 5s16 5 16 17v18l-9 4V29H17v15l-9-4z" fill="#b9c9d1" ${o}/><path d="M24 5c9 0 16 5 16 17v18l-9 4V29h-7z" fill="#8fa3ae"/><path d="M12 24h24v5H12z" fill="${K}"/><path d="M24 7c2-6 12-7 15-2-5 0-8 2-10 5z" fill="#d43a37" ${t}/>`,
    trophy: `<path d="M12 5h24v11c0 9-5 14-12 14S12 25 12 16z" fill="#ffd04a" ${o}/><path d="M12 9H5c0 8 3 12 9 13M36 9h7c0 8-3 12-9 13" fill="none" stroke="${K}" stroke-width="5"/><path d="M12 9H5c0 8 3 12 9 13M36 9h7c0 8-3 12-9 13" fill="none" stroke="#f0b030" stroke-width="2"/><path d="M21 29h6v7h7v7H14v-7h7z" fill="#c67c15" ${o}/>`,
    wet: `<path d="M24 3c4 10 14 17 14 27a14 14 0 0 1-28 0C10 20 20 13 24 3z" fill="#2f8fe0" ${o}/><path d="M16 30c0 5 3 8 7 9" fill="none" stroke="#d6f1ff" stroke-width="3.400" stroke-linecap="round"/>`,
    oil: `<path d="M10 9h28v32H10z" fill="#5a4630" ${o}/><path d="M8 7h32v6H8zM8 22h32v5H8zM8 37h32v6H8z" fill="#a3927a" ${t}/><path d="M30 13c1 6 6 8 6 13a5 5 0 0 1-10 0c0-5 3-7 4-13z" fill="#171310"/>`,
    burn: `<path d="M24 2c2 9 15 14 15 27 0 10-7 15-15 15S9 39 9 29c0-7 4-10 6-15 2 3 3 5 5 6 0-7 1-13 4-18z" fill="#ec5a26" ${o}/><path d="M24 22c1 5 7 7 7 13s-4 7-7 7-7-2-7-7 5-7 7-13z" fill="#ffd04a"/>`,
    armor: `<path d="M24 3c6 4 12 4 18 4 1 18-5 30-18 38C11 37 5 25 6 7c6 0 12 0 18-4z" fill="#9fb0ba" ${o}/><path d="M24 9v29c9-6 13-14 13-26-4 0-9-1-13-3z" fill="#6c7f8b"/>`,
    ranged: `<path d="M14 4c22 6 22 34 0 40" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M14 4c22 6 22 34 0 40" fill="none" stroke="#c98534" stroke-width="4.500" stroke-linecap="round"/><path d="M4 24h34" stroke="${K}" stroke-width="7"/><path d="M4 24h34" stroke="#fff6dc" stroke-width="3"/><path d="M46 24l-13-7 3 7-3 7z" fill="#fff" ${t}/>`,
    target: `<circle cx="24" cy="24" r="20" fill="#d43a37" ${o}/><circle cx="24" cy="24" r="13" fill="#fff6dc"/><circle cx="24" cy="24" r="6.500" fill="#d43a37"/>`,
    compass: `<circle cx="24" cy="24" r="20" fill="#f2e2b8" ${o}/><path d="M24 7l5 17-5 17-5-17z" fill="#1d4b5c" ${t}/><path d="M24 7l5 17H19z" fill="#d43a37" ${t}/>`
  };

  // 병종 그림은 전술 퍼즐과 같은 병사. 그림이 없을 때만 위의 문양을 씀
  const faces = window.PLSoldiers || {}, crestURL = {};
  Object.keys(crest).forEach((k) => { crestURL[k] = faces[k] || "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">${crest[k]}</svg>`); });

  return {
    ui: (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${ui[n] || ""}</svg>`,
    art: (n) => `<svg class="art" viewBox="0 0 48 48" aria-hidden="true">${art[n] || ""}</svg>`,
    crest: (n) => `<img class="crest" src="${crestURL[n]}" alt="" draggable="false">`,
    crestURL
  };
})();
