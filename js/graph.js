// ============================================
// graph.js
// Population Markov Simulator
// 선택 지역 출신 구성 + 추세 그래프
// ============================================

const BASE_YEAR = 2024;

const SVG_NS = "http://www.w3.org/2000/svg";

// ============================================
// 값 범위 제한
// ============================================

function clamp(value, min, max) {

    return Math.max(min, Math.min(max, value));

}

// ============================================
// 숫자 포맷
// ============================================

function formatNumber(value) {

    return Math.round(value).toLocaleString("ko-KR");

}


function formatPercent(value) {

    return `${(value * 100).toFixed(1)}%`;

}


// ============================================
// SVG 생성
// ============================================

function createSvgElement(tag, attributes = {}) {

    const element = document.createElementNS(SVG_NS, tag);

    Object.entries(attributes).forEach(([key, value]) => {

        element.setAttribute(key, value);

    });

    return element;

}


// ============================================
// 텍스트 추가
// ============================================

function addText(svg, {

    x,

    y,

    text,

    className = "graph-text",

    anchor = "middle"

}) {

    const element = createSvgElement("text", {

        x,

        y,

        "text-anchor": anchor,

        class: className

    });

    element.textContent = text;

    svg.appendChild(element);

    return element;

}
// ============================================
// 막대그래프 값 텍스트 추가
// 퍼센트 부분만 흰색 처리
// ============================================

function addBarValueText(svg, {

    x,

    y,

    rateText,

    populationText,

    className = "bar-value-label",

    anchor = "start"

}) {

    const text = createSvgElement("text", {

        x,

        y,

        "text-anchor": anchor,

        class: className

    });

    const rateTspan = createSvgElement("tspan", {

        class: "bar-rate-text"

    });

    rateTspan.textContent = rateText;

    const populationTspan = createSvgElement("tspan", {

        class: "bar-population-text"

    });

    populationTspan.textContent = ` / ${populationText}`;

    text.appendChild(rateTspan);

    text.appendChild(populationTspan);

    svg.appendChild(text);

    return text;

}


// ============================================
// 안전한 비율 계산
// ============================================

function safeRate(part, total) {

    if (total === 0) {

        return 0;

    }

    return part / total;

}


// ============================================
// 지역 구성 계산
// summary.state는 289차원 상태벡터
// 상태 순서: 현재 거주지역 * 17 + 출신지역
// ============================================

function getRegionComposition(summary, selectedRegionIndex, regions) {

    const regionCount = regions.length;

    const total = summary.population[selectedRegionIndex];

    const result = [];

    for (let originIndex = 0; originIndex < regionCount; originIndex++) {

        const stateIndex = selectedRegionIndex * regionCount + originIndex;

        const value = summary.state[stateIndex];

        result.push({

            originIndex,

            originName: regions[originIndex],

            value,

            rate: safeRate(value, total),

            isSameOrigin: originIndex === selectedRegionIndex

        });

    }

    return result.sort((a, b) => b.value - a.value);

}


// ============================================
// 지역별 추세 데이터 생성
// ============================================

function buildRegionTrend(

    analyzedHistory,

    regionIndex

) {

    return analyzedHistory.map(summary => ({

        year: BASE_YEAR + summary.year,

        population: summary.population[regionIndex],

        stay: summary.stay[regionIndex],

        migration: summary.migration[regionIndex],

        stayRate: summary.stayRate[regionIndex],

        migrationRate: summary.migrationRate[regionIndex]

    }));

}


// ============================================
// 값 범위 계산
// ============================================

function getMinMax(values) {

    const min = Math.min(...values);

    const max = Math.max(...values);

    if (min === max) {

        return {

            min: min * 0.95,

            max: max * 1.05

        };

    }

    const padding = (max - min) * 0.12;

    return {

        min: min - padding,

        max: max + padding

    };

}


// ============================================
// 좌표 변환 함수
// ============================================

function createScaler({

    xMin,

    xMax,

    yMin,

    yMax,

    left,

    right,

    top,

    bottom

}) {

    function xScale(value) {

        return left +

            ((value - xMin) / (xMax - xMin)) *

            (right - left);

    }


    function yScale(value) {

        return bottom -

            ((value - yMin) / (yMax - yMin)) *

            (bottom - top);

    }


    return {

        xScale,

        yScale

    };

}


// ============================================
// 선 path 생성
// ============================================

function createLinePath(data, xScale, yScale, valueKey) {

    return data

        .map((item, index) => {

            const x = xScale(item.year);

            const y = yScale(item[valueKey]);

            return `${index === 0 ? "M" : "L"} ${x} ${y}`;

        })

        .join(" ");

}


// ============================================
// 축 그리기
// ============================================

function drawAxis(svg, {

    left,

    right,

    top,

    bottom

}) {

    svg.appendChild(createSvgElement("line", {

        x1: left,

        y1: bottom,

        x2: right,

        y2: bottom,

        class: "graph-axis"

    }));

    svg.appendChild(createSvgElement("line", {

        x1: left,

        y1: top,

        x2: left,

        y2: bottom,

        class: "graph-axis"

    }));

}


// ============================================
// 그리드 그리기
// ============================================

function drawGrid(svg, {

    left,

    right,

    top,

    bottom,

    count = 4

}) {

    for (let i = 1; i <= count; i++) {

        const y = top + ((bottom - top) / count) * i;

        svg.appendChild(createSvgElement("line", {

            x1: left,

            y1: y,

            x2: right,

            y2: y,

            class: "graph-grid"

        }));

    }

}


// ============================================
// 현재 연도 표시선
// ============================================

function drawCurrentYearLine(svg, {

    currentYear,

    xScale,

    top,

    bottom

}) {

    const x = xScale(currentYear);

    svg.appendChild(createSvgElement("line", {

        x1: x,

        y1: top,

        x2: x,

        y2: bottom,

        class: "graph-current-year"

    }));

}


// ============================================
// 점 표시
// ============================================

function drawPoint(svg, {

    x,

    y,

    className,

    titleText

}) {

    const circle = createSvgElement("circle", {

        cx: x,

        cy: y,

        r: 5,

        class: className

    });

    const title = createSvgElement("title");

    title.textContent = titleText;

    circle.appendChild(title);

    svg.appendChild(circle);

}


// ============================================
// 왼쪽: 선택 지역 출신 구성 막대그래프
// ============================================

function renderOriginCompositionChart(

    container,

    summary,

    selectedRegionIndex,

    regions

) {

    const regionName = regions[selectedRegionIndex];

    const composition = getRegionComposition(

        summary,

        selectedRegionIndex,

        regions

    );

    const width = 720;

    const height = 430;

    const margin = {

        left: 90,

        right: 130,

        top: 52,

        bottom: 34

    };

    const left = margin.left;

    const right = width - margin.right;

    const top = margin.top;

    const bottom = height - margin.bottom;

    const chartWidth = right - left;

    const barGap = 6;

    const barHeight =

        (bottom - top - barGap * (composition.length - 1)) /

        composition.length;

    const maxValue = Math.max(

        ...composition.map(item => item.value),

        1

    );

    const svg = createSvgElement("svg", {

        viewBox: `0 0 ${width} ${height}`,

        class: "bar-svg",

        role: "img"

    });

    container.appendChild(svg);

    addText(svg, {

        x: 18,

        y: 28,

        text: `${BASE_YEAR + summary.year}년 ${regionName} 거주자 출신 구성`,

        className: "graph-title",

        anchor: "start"

    });

    composition.forEach((item, index) => {

        const y = top + index * (barHeight + barGap);

        const barWidth =

            (item.value / maxValue) *

            chartWidth;

        const barClass = item.isSameOrigin

            ? "composition-bar same-origin"

            : "composition-bar other-origin";

        svg.appendChild(createSvgElement("rect", {

            x: left,

            y,

            width: barWidth,

            height: barHeight,

            rx: 5,

            class: barClass

        }));

        addText(svg, {

            x: left - 10,

            y: y + barHeight * 0.68,

            text: item.originName,

            className: "bar-region-label",

            anchor: "end"

        });

        const rateText = formatPercent(item.rate);

const populationText = `${formatNumber(item.value)}명`;

// 항상 막대 오른쪽 바깥에 표시
const valueTextX = left + barWidth + 8;

addBarValueText(svg, {

    x: valueTextX,

    y: y + barHeight * 0.68,

    rateText,

    populationText,

    className: "bar-value-label",

    anchor: "start"

});

    });

    const note = document.createElement("div");

    note.className = "graph-note";

    note.textContent = "초록색 막대는 선택 지역 출신, 파란색 막대는 타지역 출신입니다.";

    container.appendChild(note);

}

// ============================================
// 오른쪽: 인구 / 정주율 / 이주율 추세 그래프
// ============================================

function renderTrendChart(

    container,

    analyzedHistory,

    selectedRegionIndex,

    regions,

    currentYearIndex

) {

    const regionName = regions[selectedRegionIndex];

    const trend = buildRegionTrend(

        analyzedHistory,

        selectedRegionIndex

    );

    const width = 720;

    const height = 430;

    const margin = {

        left: 78,

        right: 42,

        top: 72,

        bottom: 48

    };

    const left = margin.left;

    const right = width - margin.right;

    const top = margin.top;

    const bottom = height - margin.bottom;

    const years = trend.map(item => item.year);

    const populations = trend.map(item => item.population);

    const xMin = Math.min(...years);

    const xMax = Math.max(...years);

    const populationRange = getMinMax(populations);

    const middle = 238;

    const populationChart = {

        top,

        bottom: middle - 26

    };

    const rateChart = {

        top: middle + 52,

        bottom

    };

    const populationScaler = createScaler({

        xMin,

        xMax,

        yMin: populationRange.min,

        yMax: populationRange.max,

        left,

        right,

        top: populationChart.top,

        bottom: populationChart.bottom

    });

    const rateScaler = createScaler({

        xMin,

        xMax,

        yMin: 0,

        yMax: 1,

        left,

        right,

        top: rateChart.top,

        bottom: rateChart.bottom

    });

    const svg = createSvgElement("svg", {

        viewBox: `0 0 ${width} ${height}`,

        class: "trend-svg",

        role: "img"

    });

    container.appendChild(svg);

    const tooltip = document.createElement("div");

    tooltip.className = "graph-tooltip";

    tooltip.style.display = "none";

    container.appendChild(tooltip);

    addText(svg, {

        x: 18,

        y: 30,

        text: `${regionName} 인구·정주율·이주율 추세`,

        className: "graph-title",

        anchor: "start"

    });

    // ----------------------------
    // 위 그래프: 총인구
    // ----------------------------

    drawGrid(svg, {

        left,

        right,

        top: populationChart.top,

        bottom: populationChart.bottom

    });

    drawAxis(svg, {

        left,

        right,

        top: populationChart.top,

        bottom: populationChart.bottom

    });

    addText(svg, {

        x: left,

        y: populationChart.top - 16,

        text: "총인구",

        className: "graph-subtitle",

        anchor: "start"

    });

    svg.appendChild(createSvgElement("path", {

        d: createLinePath(

            trend,

            populationScaler.xScale,

            populationScaler.yScale,

            "population"

        ),

        class: "graph-line population-line"

    }));

    addText(svg, {

        x: left - 12,

        y: populationChart.top + 4,

        text: formatNumber(populationRange.max),

        className: "graph-axis-label",

        anchor: "end"

    });

    addText(svg, {

        x: left - 12,

        y: populationChart.bottom + 4,

        text: formatNumber(populationRange.min),

        className: "graph-axis-label",

        anchor: "end"

    });

    // ----------------------------
    // 아래 그래프: 정주율 / 이주율
    // ----------------------------

    drawGrid(svg, {

        left,

        right,

        top: rateChart.top,

        bottom: rateChart.bottom

    });

    drawAxis(svg, {

        left,

        right,

        top: rateChart.top,

        bottom: rateChart.bottom

    });

    addText(svg, {

        x: left,

        y: rateChart.top - 16,

        text: "정주율 / 이주율",

        className: "graph-subtitle",

        anchor: "start"

    });

    svg.appendChild(createSvgElement("path", {

        d: createLinePath(

            trend,

            rateScaler.xScale,

            rateScaler.yScale,

            "stayRate"

        ),

        class: "graph-line stay-rate-line"

    }));

    svg.appendChild(createSvgElement("path", {

        d: createLinePath(

            trend,

            rateScaler.xScale,

            rateScaler.yScale,

            "migrationRate"

        ),

        class: "graph-line migration-rate-line"

    }));

    addText(svg, {

        x: left - 12,

        y: rateChart.top + 4,

        text: "100%",

        className: "graph-axis-label",

        anchor: "end"

    });

    addText(svg, {

        x: left - 12,

        y: rateChart.bottom + 4,

        text: "0%",

        className: "graph-axis-label",

        anchor: "end"

    });

    // ----------------------------
    // x축 연도
    // ----------------------------

    addText(svg, {

        x: left,

        y: height - 20,

        text: `${xMin}`,

        className: "graph-axis-label",

        anchor: "middle"

    });

    addText(svg, {

        x: right,

        y: height - 20,

        text: `${xMax}`,

        className: "graph-axis-label",

        anchor: "middle"

    });

    // ----------------------------
    // 현재 연도 강조
    // ----------------------------

    const currentSummary = analyzedHistory[currentYearIndex];

    const currentYear = BASE_YEAR + currentSummary.year;

    const currentData = trend[currentYearIndex];

    drawCurrentYearLine(svg, {

        currentYear,

        xScale: populationScaler.xScale,

        top: populationChart.top,

        bottom: populationChart.bottom

    });

    drawCurrentYearLine(svg, {

        currentYear,

        xScale: rateScaler.xScale,

        top: rateChart.top,

        bottom: rateChart.bottom

    });

    drawPoint(svg, {

        x: populationScaler.xScale(currentYear),

        y: populationScaler.yScale(currentData.population),

        className: "graph-point population-point",

        titleText: `${currentYear}년 총인구: ${formatNumber(currentData.population)}명`

    });

    drawPoint(svg, {

        x: rateScaler.xScale(currentYear),

        y: rateScaler.yScale(currentData.stayRate),

        className: "graph-point stay-rate-point",

        titleText: `${currentYear}년 정주율: ${formatPercent(currentData.stayRate)}`

    });

    drawPoint(svg, {

        x: rateScaler.xScale(currentYear),

        y: rateScaler.yScale(currentData.migrationRate),

        className: "graph-point migration-rate-point",

        titleText: `${currentYear}년 이주율: ${formatPercent(currentData.migrationRate)}`

    });

    // ----------------------------
    // 마우스 hover용 세로선
    // ----------------------------

    const hoverLineTop = createSvgElement("line", {

        x1: left,

        y1: populationChart.top,

        x2: left,

        y2: populationChart.bottom,

        class: "graph-hover-line"

    });

    const hoverLineBottom = createSvgElement("line", {

        x1: left,

        y1: rateChart.top,

        x2: left,

        y2: rateChart.bottom,

        class: "graph-hover-line"

    });

    hoverLineTop.style.display = "none";

    hoverLineBottom.style.display = "none";

    svg.appendChild(hoverLineTop);

    svg.appendChild(hoverLineBottom);

    // ----------------------------
    // 마우스 감지 영역
    // ----------------------------

    const hoverArea = createSvgElement("rect", {

        x: left,

        y: populationChart.top,

        width: right - left,

        height: rateChart.bottom - populationChart.top,

        class: "graph-hover-area"

    });

    svg.appendChild(hoverArea);

    hoverArea.addEventListener("mousemove", event => {

        const svgRect = svg.getBoundingClientRect();

        const containerRect = container.getBoundingClientRect();

        const svgX =

            ((event.clientX - svgRect.left) / svgRect.width) *

            width;

        const ratio = clamp(

            (svgX - left) / (right - left),

            0,

            1

        );

        const nearestIndex = Math.round(

            ratio * (trend.length - 1)

        );

        const item = trend[nearestIndex];

        const hoverYear = item.year;

        const hoverX = populationScaler.xScale(hoverYear);

        hoverLineTop.setAttribute("x1", hoverX);

        hoverLineTop.setAttribute("x2", hoverX);

        hoverLineBottom.setAttribute("x1", hoverX);

        hoverLineBottom.setAttribute("x2", hoverX);

        hoverLineTop.style.display = "block";

        hoverLineBottom.style.display = "block";

        tooltip.innerHTML = `
            <strong>${hoverYear}년 ${regionName}</strong>
            <span>총인구: ${formatNumber(item.population)}명</span>
            <span>정주율: ${formatPercent(item.stayRate)}</span>
            <span>이주율: ${formatPercent(item.migrationRate)}</span>
        `;

        tooltip.style.display = "flex";

        const tooltipX = event.clientX - containerRect.left + 14;

        const tooltipY = event.clientY - containerRect.top + 14;

        tooltip.style.left = `${tooltipX}px`;

        tooltip.style.top = `${tooltipY}px`;

    });

    hoverArea.addEventListener("mouseleave", () => {

        tooltip.style.display = "none";

        hoverLineTop.style.display = "none";

        hoverLineBottom.style.display = "none";

    });

    // ----------------------------
    // 범례
    // ----------------------------

    const legend = document.createElement("div");

    legend.className = "graph-legend";

    legend.innerHTML = `
        <span class="legend-item population">총인구</span>
        <span class="legend-item stay">정주율</span>
        <span class="legend-item migration">이주율</span>
    `;

    container.appendChild(legend);

}


// ============================================
// 외부 호출 함수
// main.js에서 기존처럼 renderGraph(...) 호출
// ============================================

export function renderGraph(

    graphElement,

    analyzedHistory,

    selectedRegionIndex,

    regions,

    currentYearIndex = 0

) {

    if (!graphElement) {

        console.warn("graphElement가 없습니다.");

        return;

    }

    if (!analyzedHistory || analyzedHistory.length === 0) {

        graphElement.textContent = "그래프 데이터가 없습니다.";

        return;

    }

    graphElement.innerHTML = "";

    const currentSummary = analyzedHistory[currentYearIndex];

    const layout = document.createElement("div");

    layout.className = "graph-layout";

    const leftPanel = document.createElement("div");

    leftPanel.className = "graph-card graph-card-left";

    const rightPanel = document.createElement("div");

    rightPanel.className = "graph-card graph-card-right";

    layout.appendChild(leftPanel);

    layout.appendChild(rightPanel);

    graphElement.appendChild(layout);

    renderOriginCompositionChart(

        leftPanel,

        currentSummary,

        selectedRegionIndex,

        regions

    );

    renderTrendChart(

        rightPanel,

        analyzedHistory,

        selectedRegionIndex,

        regions,

        currentYearIndex

    );

}
