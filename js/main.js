// ============================================
// main.js
// Population Markov Simulator
// 전체 모듈 연결 및 실행 제어
// 디버깅 강화 + 기존 기능 유지 버전
// ============================================

console.log("main.js 파일 진입 성공");

import {
    Data,
    initializeData
} from "./transition.js";

import {
    initializeOriginData,
    compressPopulation,
    getRegionComposition,
    getOriginPopulation
} from "./blockMatrix.js";

import {
    simulate
} from "./simulator.js";

import {
    analyzeHistory,
    getRegionDetail,
    getOriginDetail,
    getOverallTrend
} from "./analysis.js";

import {
    renderKoreaMap
} from "./koreaMap.js";

import {
    renderGraph
} from "./graph.js";

// ============================================
// 기본 설정
// ============================================

const BASE_YEAR = 2024;
const DEFAULT_SIMULATION_YEARS = 30;


// ============================================
// 전역 실행 결과 저장
// 나중에 map.js, graph.js, ui.js에서 사용 가능
// ============================================

export const AppState = {

    simulationYears: DEFAULT_SIMULATION_YEARS,

    simulationResult: null,

    analyzedHistory: null,

    currentYearIndex: 0,

    selectedRegionIndex: 0,

    selectedOriginIndex: 0

};

// renderMap 발사대
function renderMap(yearIndex = 0) {

    const mapElement = getElement("map");

    if (!mapElement) {

        return;

    }

    const summary = AppState.analyzedHistory[yearIndex];

    renderKoreaMap(

        mapElement,

        summary,

        Data.regions,

        {

            selectedRegionIndex: AppState.selectedRegionIndex,

            onRegionClick: regionIndex => {

                AppState.selectedRegionIndex = regionIndex;

                const select = getElement("regionSelect");

                if (select) {

                    select.value = regionIndex;

                }

                renderBasicSummary(AppState.currentYearIndex);
                renderMap(AppState.currentYearIndex);
                renderCurrentGraph(AppState.currentYearIndex);

            }

        }

    );

}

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
// DOM 요소 가져오기
// 없으면 null 반환
// ============================================

function getElement(id) {

    return document.getElementById(id);

}


// ============================================
// 화면 상태 출력
// 초기화 과정에서 어디까지 진행됐는지 확인용
// ============================================

function showStatus(message) {

    console.log(message);

    const output = getElement("output");

    if (!output) {

        return;

    }

    output.innerHTML = `
        <section class="summary-card">
            <h2>상태</h2>
            <p>${message}</p>
        </section>
    `;

}


// ============================================
// 화면 오류 출력
// ============================================

function showError(error) {

    console.error("초기화 중 오류 발생:", error);

    const output = getElement("output");

    if (!output) {

        return;

    }

    output.innerHTML = `
        <section class="summary-card error">
            <h2>오류 발생</h2>

            <p>
                <strong>메시지:</strong>
                ${error.message}
            </p>

            <p>
                CSV 파일 경로, 파일명, Live Server 실행 여부,
                export/import 함수 이름을 확인하세요.
            </p>
        </section>
    `;

}


// ============================================
// 간단한 HTML 출력
// 아직 미완성 느낌
// 선택 지역 기준 정주율 / 이주율 출력
// ============================================

function renderBasicSummary(yearIndex = 0) {

    const output = getElement("output");

    if (!output) {

        console.warn("output 요소를 찾지 못했습니다.");

        return;

    }

    if (!AppState.analyzedHistory) {

        output.innerHTML = `
            <section class="summary-card error">
                <h2>분석 결과 없음</h2>
                <p>AppState.analyzedHistory가 아직 생성되지 않았습니다.</p>
            </section>
        `;

        return;

    }

    const summary = AppState.analyzedHistory[yearIndex];

    if (!summary) {

        output.innerHTML = `
            <section class="summary-card error">
                <h2>연도 데이터 없음</h2>
                <p>${yearIndex}번째 연도 데이터를 찾지 못했습니다.</p>
            </section>
        `;

        return;

    }

    const regionIndex = AppState.selectedRegionIndex;

    const regionName = Data.regions[regionIndex];

    const detail = getRegionDetail(summary, regionIndex);

    const nationalTotal = summary.totalPopulation;

    output.innerHTML = `
        <section class="summary-card">
            <h2>${BASE_YEAR + summary.year}년 ${regionName}</h2>

            <p>
                <strong>전국 총인구:</strong>
                ${formatNumber(nationalTotal)}명
            </p>

            <p>
                <strong>${regionName} 총인구:</strong>
                ${formatNumber(detail.total)}명
            </p>
            <p>
                <strong>정주민:</strong>
                ${formatNumber(detail.stay)}명
                (${formatPercent(detail.stayRate)})
            </p>

            <p>
                <strong>이주민:</strong>
                ${formatNumber(detail.migration)}명
                (${formatPercent(detail.migrationRate)})
            </p>

            <hr>

            <p>
                <strong>${regionName} 정주율:</strong>
                ${formatPercent(detail.stayRate)}
            </p>

            <p>
                <strong>${regionName} 이주율:</strong>
                ${formatPercent(detail.migrationRate)}
            </p>

            <p class="summary-note">
                정주민은 현재 거주지역과 출신지역이 같은 인구이고,
                이주민은 현재 거주지역과 출신지역이 다른 인구입니다.
            </p>
        </section>
    `;

}


// ============================================
// 콘솔 검증 출력
// ============================================

function logDebugInfo() {

    console.log("========== DATA CHECK ==========");

    console.log("지역 수:", Data.regions.length);

    console.log("지역 목록:", Data.regions);

    console.log("일반 전이행렬 P:", Data.P.length, "x", Data.P[0]?.length);

    console.log("정주행렬 D:", Data.D.length, "x", Data.D[0]?.length);

    console.log("이주행렬 M:", Data.M.length, "x", Data.M[0]?.length);

    console.log("일반 인구벡터:", Data.population.length);

    console.log("출신추적 전이행렬 origin.P:", Data.origin.P?.length, "x", Data.origin.P?.[0]?.length);

    console.log("출신추적 인구벡터:", Data.origin.population?.length);

    console.log("시뮬레이션 history 길이:", AppState.simulationResult?.history?.length);

    console.log("분석 history 길이:", AppState.analyzedHistory?.length);

    console.log("초기 지역별 총인구:", compressPopulation(Data.origin.population));

    console.log("0년차 분석:", AppState.analyzedHistory[0]);

    console.log(`${DEFAULT_SIMULATION_YEARS}년차 분석:`, AppState.analyzedHistory[DEFAULT_SIMULATION_YEARS]);

    console.log("전체 추세:", getOverallTrend(AppState.analyzedHistory));

    console.log("================================");

}


// ============================================
// 지역 선택 옵션 생성
// 나중에 UI 확장용
// ============================================

function setupRegionSelector() {

    const select = getElement("regionSelect");

    if (!select) {

        console.warn("regionSelect 요소를 찾지 못했습니다.");

        return;

    }

    select.innerHTML = "";

    Data.regions.forEach((region, index) => {

        const option = document.createElement("option");

        option.value = index;

        option.textContent = region;

        select.appendChild(option);

    });

    select.value = AppState.selectedRegionIndex;

    select.addEventListener("change", event => {

        AppState.selectedRegionIndex = Number(event.target.value);

        renderBasicSummary(AppState.currentYearIndex);
        renderMap(AppState.currentYearIndex);
        renderCurrentGraph(AppState.currentYearIndex);

    });

}


// ============================================
// 연도 슬라이더 설정
// 나중에 지도/그래프와 연결
// ============================================

function setupYearSlider() {

    const slider = getElement("yearSlider");

    const yearLabel = getElement("yearLabel");

    if (!slider) {

        console.warn("yearSlider 요소를 찾지 못했습니다.");

        return;

    }

    slider.min = 0;

    slider.max = AppState.simulationYears;

    slider.value = AppState.currentYearIndex;

    if (yearLabel) {

        yearLabel.textContent = `${BASE_YEAR + AppState.currentYearIndex}년`;

    }

    slider.addEventListener("input", event => {

        AppState.currentYearIndex = Number(event.target.value);

        if (yearLabel) {

            yearLabel.textContent = `${BASE_YEAR + AppState.currentYearIndex}년`;

        }

        renderBasicSummary(AppState.currentYearIndex);
        renderMap(AppState.currentYearIndex);
        renderCurrentGraph(AppState.currentYearIndex);

    });

}


// ============================================
// 실행 버튼 설정
// 버튼을 눌렀을 때 다시 시뮬레이션 실행
// ============================================

function setupRunButton() {

    const button = getElement("runButton");

    if (!button) {

        console.warn("runButton 요소를 찾지 못했습니다.");

        return;

    }

    button.addEventListener("click", () => {

        showStatus("시뮬레이션 재실행 중");

        runSimulation(DEFAULT_SIMULATION_YEARS);

        setupYearSlider();

        renderBasicSummary(AppState.currentYearIndex);
        renderMap(AppState.currentYearIndex);
        renderCurrentGraph(AppState.currentYearIndex);

        console.log("시뮬레이션 재실행 완료");

    });

}


// ============================================
// 출신 분석 테스트
// 특정 출신이 전국에 어떻게 퍼졌는지 확인
// ============================================

function logOriginExample(originIndex = 0, yearIndex = AppState.simulationYears) {

    const summary = AppState.analyzedHistory[yearIndex];

    if (!summary) {

        console.warn("출신 분석용 summary를 찾지 못했습니다.");

        return;

    }

    const originName = Data.regions[originIndex];

    const detail = getOriginDetail(summary, originIndex);

    console.log(`========== ${BASE_YEAR + summary.year}년 ${originName} 출신 전국 분포 ==========`);

    detail.distribution.forEach((value, regionIndex) => {

        console.log(
            `${Data.regions[regionIndex]}: ${formatNumber(value)}명 (${formatPercent(detail.distributionRate[regionIndex])})`
        );

    });

}


// ============================================
// 거주지역 출신 구성 테스트
// 특정 지역 거주자가 어디 출신인지 확인
// ============================================

function logRegionCompositionExample(regionIndex = 0, yearIndex = AppState.simulationYears) {

    const summary = AppState.analyzedHistory[yearIndex];

    if (!summary) {

        console.warn("지역 구성 분석용 summary를 찾지 못했습니다.");

        return;

    }

    const regionName = Data.regions[regionIndex];

    const composition = getRegionComposition(

        summary.state,

        regionIndex

    );

    const total = composition.reduce((sum, value) => sum + value, 0);

    console.log(`========== ${BASE_YEAR + summary.year}년 ${regionName} 거주자 출신 구성 ==========`);

    composition.forEach((value, originIndex) => {

        const rate = total === 0 ? 0 : value / total;

        console.log(
            `${Data.regions[originIndex]} 출신: ${formatNumber(value)}명 (${formatPercent(rate)})`
        );

    });

}


// ============================================
// 그래프 관련 그리기
// ============================================
function renderCurrentGraph(yearIndex = 0) {

    const graphElement = getElement("graph");

    if (!graphElement) {

        return;

    }

    renderGraph(

        graphElement,

        AppState.analyzedHistory,

        AppState.selectedRegionIndex,

        Data.regions,

        yearIndex

    );

}

// ============================================
// 전체 시뮬레이션 실행
// ============================================

function runSimulation(years = DEFAULT_SIMULATION_YEARS) {

    AppState.simulationYears = years;

    AppState.simulationResult = simulate(

        Data.origin.P,

        Data.origin.population,

        years

    );

    AppState.analyzedHistory = analyzeHistory(

        AppState.simulationResult.history

    );

    AppState.currentYearIndex = 0;

}


// ============================================
// 앱 초기화
// ============================================

async function initializeApp() {

    try {

        showStatus("main.js 실행됨");

        showStatus("데이터 로딩 시작");

        await initializeData();

        showStatus("기본 데이터 로딩 완료");

        initializeOriginData();

        showStatus("출신추적 데이터 생성 완료");

        runSimulation(DEFAULT_SIMULATION_YEARS);

        showStatus("시뮬레이션 및 분석 완료");

        setupRegionSelector();

        setupYearSlider();

        setupRunButton();

        renderBasicSummary(0);
        renderMap(0);
        renderCurrentGraph(0);

        logDebugInfo();

        logOriginExample(0, DEFAULT_SIMULATION_YEARS);

        logRegionCompositionExample(0, DEFAULT_SIMULATION_YEARS);

        console.log("앱 초기화 완료");

    }

    catch (error) {

        showError(error);

    }

}


// ============================================
// 실행
// DOM이 준비된 후 앱 실행
// ============================================

document.addEventListener("DOMContentLoaded", () => {

    initializeApp();

});
