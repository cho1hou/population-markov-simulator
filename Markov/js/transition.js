// ================================================
// transition.js
// Population Markov Simulator
// 데이터 관리 모듈
// ================================================


// ================================================
// 전체 데이터 저장 객체
// ================================================

export const Data = {

    // -------------------------------
    // 지역 정보
    // -------------------------------

    regions: [],


    // -------------------------------
    // 초기 인구 (17차원)
    // -------------------------------

    population: [],


    // -------------------------------
    // 전이행렬
    // -------------------------------

    P: [],


    // -------------------------------
    // 정주행렬
    // -------------------------------

    D: [],


    // -------------------------------
    // 이주행렬
    // -------------------------------

    M: [],


    // -------------------------------
    // 출신추적(289차원)
    // blockMatrix.js에서 자동 생성
    // -------------------------------

    origin: {

        population: null,

        P: null,

        D: null,

        M: null

    }

};


// ================================================
// CSV 파일 경로
// import.meta.url 기준이라 js 폴더 위치와 무관하게 안정적
// ================================================

const TRANSITION_CSV_PATH = new URL(
    "../data/P_Transition_Matrix.csv",
    import.meta.url
);

const POPULATION_CSV_PATH = new URL(
    "../data/X_Initial_AllPopulation_Matrix.csv",
    import.meta.url
);


// ================================================
// CSV 한 줄 파싱
// 따옴표 안의 쉼표를 보존
// 예: "9,335,444" → 하나의 셀로 처리
// ================================================

function parseCSVLine(line) {

    const result = [];

    let current = "";

    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {

        const char = line[i];

        const next = line[i + 1];

        if (char === '"' && inQuotes && next === '"') {

            current += '"';

            i++;

            continue;

        }

        if (char === '"') {

            inQuotes = !inQuotes;

            continue;

        }

        if (char === "," && !inQuotes) {

            result.push(current.trim());

            current = "";

            continue;

        }

        current += char;

    }

    result.push(current.trim());

    return result;

}


// ================================================
// 문자열 정리
// BOM, 따옴표 제거
// ================================================

function cleanText(value) {

    return String(value ?? "")
        .replace(/^\uFEFF/, "")
        .replace(/^"|"$/g, "")
        .trim();

}


// ================================================
// 숫자 변환
// 천 단위 쉼표 제거
// ================================================

function parseNumber(value) {

    const cleaned = cleanText(value).replace(/,/g, "");

    const number = Number(cleaned);

    if (Number.isNaN(number)) {

        throw new Error(`숫자로 변환할 수 없는 값입니다: ${value}`);

    }

    return number;

}


// ================================================
// CSV 읽기
// ================================================

async function readCSV(path) {

    const response = await fetch(path);

    if (!response.ok) {

        throw new Error(`CSV 읽기 실패 : ${path}`);

    }

    const text = await response.text();

    return text
        .trim()
        .split(/\r?\n/)
        .filter(line => line.trim().length > 0)
        .map(parseCSVLine);

}


// ================================================
// 전이행렬(P) 읽기
// ================================================

async function loadTransition() {

    const csv = await readCSV(TRANSITION_CSV_PATH);

    Data.regions = csv[0]
        .slice(1)
        .map(cleanText);

    Data.P = csv
        .slice(1)
        .map(row => row.slice(1).map(parseNumber));

    if (Data.P.length !== Data.regions.length) {

        throw new Error("전이행렬의 행 수와 지역 수가 일치하지 않습니다.");

    }

    for (const row of Data.P) {

        if (row.length !== Data.regions.length) {

            throw new Error("전이행렬의 열 수와 지역 수가 일치하지 않습니다.");

        }

    }

}


// ================================================
// 초기 인구 읽기
// ================================================

async function loadPopulation() {

    const csv = await readCSV(POPULATION_CSV_PATH);

    Data.population = csv
        .slice(1)
        .map(row => parseNumber(row[1]));

    if (Data.population.length !== Data.regions.length) {

        throw new Error("초기 인구벡터 길이와 지역 수가 일치하지 않습니다.");

    }

}


// ================================================
// D(정주), M(이주) 생성
// D : 대각성분만
// M : 비대각성분만
// ================================================

function buildDM() {

    const n = Data.P.length;

    Data.D = Array.from(

        { length: n },

        () => new Array(n).fill(0)

    );

    Data.M = Array.from(

        { length: n },

        () => new Array(n).fill(0)

    );

    for (let i = 0; i < n; i++) {

        for (let j = 0; j < n; j++) {

            if (i === j) {

                Data.D[i][j] = Data.P[i][j];

            }

            else {

                Data.M[i][j] = Data.P[i][j];

            }

        }

    }

}


// ================================================
// 현재 상태벡터 차원 반환
// 17 또는 289 자동 판별
// ================================================

export function getStateSize() {

    if (Data.origin.P !== null) {

        return Data.origin.P.length;

    }

    return Data.P.length;

}


// ================================================
// 현재 출신추적 사용 여부
// ================================================

export function usingOriginMatrix() {

    return Data.origin.P !== null;

}


// ================================================
// 데이터 초기화
// ================================================

export async function initializeData() {

    await loadTransition();

    await loadPopulation();

    buildDM();

}
