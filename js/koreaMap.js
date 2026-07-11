// ============================================
// koreaMap.js
// Population Markov Simulator
// 시·도 영역 SVG 지도 시각화
// ============================================


// ============================================
// SVG 파일 경로
// koreaMap.js는 js 폴더 안에 있으므로 ../assets 사용
// ============================================

const SVG_PATH = new URL("../assets/korea-sido.svg", import.meta.url);


// ============================================
// SVG id 이름 보정
// CSV/Data.regions와 SVG path id가 다른 경우 연결
// ============================================

const REGION_ID_ALIAS = {

    "강원특별자치도": "강원도",

    "전북특별자치도": "전라북도"

};


// ============================================
// 라벨 위치 미세 조정
// 단위는 SVG viewBox 좌표 단위
// ============================================

const LABEL_OFFSET = {

    "서울특별시": { x: 0, y: -10 },

    "부산광역시": { x: 10, y: 4 },

    "대구광역시": { x: 8, y: -4 },

    "인천광역시": { x: 60, y: 20 },

    "광주광역시": { x: -6, y: -2 },

    "대전광역시": { x: 8, y: 10 },

    "울산광역시": { x: 12, y: -2 },

    "세종특별자치시": { x: 0, y: -8 },

    "경기도": { x: 15, y: 60 },

    "강원특별자치도": { x: 12, y: 30 },

    "충청북도": { x: -20, y: -20 },

    "충청남도": { x: 0, y: 40 },

    "전북특별자치도": { x: 0, y: -4 },

    "전라남도": { x: 30, y: 10 },

    "경상북도": { x: -50, y: 40 },

    "경상남도": { x: -15, y: 4 },

    "제주특별자치도": { x: 0, y: -6 }

};


// ============================================
// SVG 캐시
// ============================================

let svgTemplatePromise = null;

let renderSerial = 0;


// ============================================
// 숫자 포맷
// ============================================

function formatNumber(value) {

    return Math.round(value).toLocaleString("ko-KR");

}


function formatPercent(value) {

    return `${(value * 100).toFixed(2)}%`;

}


// ============================================
// 정주율 기준 색상
// 정주율 높음: 파란색 계열
// 정주율 낮음: 보라/분홍 계열
// ============================================

function getRegionColor(stayRate) {

    if (stayRate >= 0.8) {

        return "#a1e3ff";

    }

    if (stayRate >= 0.6) {

        return "#73b2ff";

    }

    if (stayRate >= 0.4) {

        return "#a78bfa";

    }

    if (stayRate >= 0.2) {

        return "#e67eb4";

    }

    return "#ff0026";

}


// ============================================
// SVG 로드
// ============================================

async function loadSvgTemplate() {

    if (!svgTemplatePromise) {

        svgTemplatePromise = fetch(SVG_PATH)
            .then(response => {

                if (!response.ok) {

                    throw new Error(`SVG 지도 파일을 불러오지 못했습니다: ${SVG_PATH}`);

                }

                return response.text();

            })
            .then(svgText => {

                const parser = new DOMParser();

                const doc = parser.parseFromString(svgText, "image/svg+xml");

                const parseError = doc.querySelector("parsererror");

                if (parseError) {

                    throw new Error("korea-sido.svg 파싱 중 오류가 발생했습니다.");

                }

                const svg = doc.querySelector("svg");

                if (!svg) {

                    throw new Error("korea-sido.svg 안에서 <svg> 요소를 찾지 못했습니다.");

                }

                return svg;

            });

    }

    return svgTemplatePromise;

}


// ============================================
// 지도 비우기
// ============================================

function clearMap(mapElement) {

    mapElement.innerHTML = "";

}


// ============================================
// 범례 생성
// ============================================

function createLegend() {

    const legend = document.createElement("div");

    legend.className = "map-legend";

    legend.innerHTML = `
        <div class="legend-title">표시 기준</div>
        <div>■ 영역 색상: 출신 기준 정주율</div>
        <div>■ 노란 윤곽선: 선택 지역</div>
        <div>■ 마우스 오버: 지역 강조</div>
    `;

    return legend;

}


// ============================================
// 지역 path 찾기
// SVG 안의 path id가 한글 지역명인 구조 사용
// ============================================

function findRegionPath(svg, regionName) {

    const svgId = REGION_ID_ALIAS[regionName] ?? regionName;

    return svg.querySelector(`[id="${svgId}"]`);

}


// ============================================
// path 위에 기존 title이 있으면 제거
// ============================================

function removeOldTitle(path) {

    const oldTitles = path.querySelectorAll("title");

    oldTitles.forEach(title => title.remove());

}


// ============================================
// path tooltip 생성
// ============================================

function appendTooltip({

    path,

    region,

    population,

    stay,

    migration,

    stayRate,

    migrationRate

}) {

    removeOldTitle(path);

    const title = document.createElementNS(

        "http://www.w3.org/2000/svg",

        "title"

    );

    title.textContent = `
${region}
총인구: ${formatNumber(population)}명
정주민: ${formatNumber(stay)}명 (${formatPercent(stayRate)})
이주민: ${formatNumber(migration)}명 (${formatPercent(migrationRate)})
    `.trim();

    path.appendChild(title);

}


// ============================================
// 지역 path 스타일 적용
// ============================================

function styleRegionPath({

    path,

    index,

    region,

    summary,

    selectedRegionIndex,

    onRegionClick

}) {

    const population = summary.population[index];

    const stay = summary.stay[index];

    const migration = summary.migration[index];

    const stayRate = summary.stayRate[index];

    const migrationRate = summary.migrationRate[index];

    path.classList.add("sido-region");

    path.dataset.regionIndex = String(index);

    path.dataset.regionName = region;

    path.style.setProperty("--region-fill", getRegionColor(stayRate));

    if (index === selectedRegionIndex) {

        path.classList.add("selected");

    }

    path.addEventListener("mouseenter", () => {

        path.classList.add("hovered");

    });

    path.addEventListener("mouseleave", () => {

        path.classList.remove("hovered");

    });

    path.addEventListener("click", () => {

        if (onRegionClick) {

            onRegionClick(index);

        }

    });

    appendTooltip({

        path,

        region,

        population,

        stay,

        migration,

        stayRate,

        migrationRate

    });

}


// ============================================
// SVG path의 bbox 기준으로 라벨 위치 계산
// ============================================

function getLabelPosition(path, regionName) {

    const bbox = path.getBBox();

    const offset = LABEL_OFFSET[regionName] ?? { x: 0, y: -6 };

    return {

        x: bbox.x + bbox.width / 2 + offset.x,

        y: bbox.y + bbox.height * 0.38 + offset.y

    };

}


// ============================================
// SVG 텍스트 라벨 생성
// ============================================

function createSvgLabel({

    svg,

    path,

    region,

    population,

    selected

}) {

    const position = getLabelPosition(path, region);

    const text = document.createElementNS(

        "http://www.w3.org/2000/svg",

        "text"

    );

    text.classList.add("sido-label");

    if (selected) {

        text.classList.add("selected");

    }

    text.setAttribute("x", position.x);

    text.setAttribute("y", position.y);

    text.setAttribute("text-anchor", "middle");

    const nameLine = document.createElementNS(

        "http://www.w3.org/2000/svg",

        "tspan"

    );

    nameLine.classList.add("sido-label-name");

    nameLine.setAttribute("x", position.x);

    nameLine.setAttribute("dy", "0");

    nameLine.textContent = region;

    const populationLine = document.createElementNS(

        "http://www.w3.org/2000/svg",

        "tspan"

    );

    populationLine.classList.add("sido-label-population");

    populationLine.setAttribute("x", position.x);

    populationLine.setAttribute("dy", "16");

    populationLine.textContent = formatNumber(population);

    text.appendChild(nameLine);

    text.appendChild(populationLine);

    svg.appendChild(text);

}


// ============================================
// 지도 렌더링
// 기존 main.js와 호환됨
// renderKoreaMap(mapElement, summary, Data.regions, options)
// ============================================

export function renderKoreaMap(

    mapElement,

    summary,

    regions,

    options = {}

) {

    if (!mapElement) {

        console.warn("mapElement가 없습니다.");

        return;

    }

    if (!summary) {

        console.warn("summary가 없습니다.");

        return;

    }

    if (!regions || regions.length === 0) {

        console.warn("regions가 비어 있습니다.");

        return;

    }

    const currentSerial = ++renderSerial;

    clearMap(mapElement);

    const title = document.createElement("div");

    title.className = "map-title";

    title.textContent = `${2024 + summary.year}년 지역별 인구 및 정주율`;

    mapElement.appendChild(title);

    const loading = document.createElement("div");

    loading.className = "map-loading";

    loading.textContent = "지도 SVG를 불러오는 중입니다.";

    mapElement.appendChild(loading);

    loadSvgTemplate()
        .then(svgTemplate => {

            if (currentSerial !== renderSerial) {

                return;

            }

            clearMap(mapElement);

            const selectedRegionIndex = options.selectedRegionIndex ?? 0;

            const onRegionClick = options.onRegionClick ?? null;

            const title = document.createElement("div");

            title.className = "map-title";

            title.textContent = `${2024 + summary.year}년 지역별 인구 및 정주율`;

            mapElement.appendChild(title);

            const layer = document.createElement("div");

            layer.className = "map-layer svg-map-layer";

            const svg = svgTemplate.cloneNode(true);

            svg.classList.add("sido-map-svg");

            svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

            layer.appendChild(svg);

            mapElement.appendChild(layer);

            for (let i = 0; i < regions.length; i++) {

                const region = regions[i];

                const path = findRegionPath(svg, region);

                if (!path) {

                    console.warn(`${region} 영역 path를 찾지 못했습니다.`);

                    continue;

                }

                styleRegionPath({

                    path,

                    index: i,

                    region,

                    summary,

                    selectedRegionIndex,

                    onRegionClick

                });

            }

            for (let i = 0; i < regions.length; i++) {

                const region = regions[i];

                const path = findRegionPath(svg, region);

                if (!path) {

                    continue;

                }

                createSvgLabel({

                    svg,

                    path,

                    region,

                    population: summary.population[i],

                    selected: i === selectedRegionIndex

                });

            }

            mapElement.appendChild(createLegend());

        })
        .catch(error => {

            if (currentSerial !== renderSerial) {

                return;

            }

            clearMap(mapElement);

            mapElement.innerHTML = `
                <section class="summary-card error">
                    <h2>지도 오류</h2>
                    <p>${error.message}</p>
                    <p>assets/korea-sido.svg 파일과 SVG path id를 확인하세요.</p>
                </section>
            `;

            console.error(error);

        });

}


// ============================================
// 지도 비우기
// ============================================

export function resetKoreaMap(mapElement) {

    if (!mapElement) {

        return;

    }

    mapElement.innerHTML = "지도 영역";

}
