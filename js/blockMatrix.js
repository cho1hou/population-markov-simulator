// ============================================
// blockMatrix.js
// Population Markov Simulator
// 출신추적(Block Markov) 라이브러리
// ============================================

import { zeroMatrix } from "./matrix.js";
import { Data } from "./transition.js";


// ============================================
// 상태벡터 길이에서 지역 수 자동 계산
// 289 → 17
// ============================================

function inferRegionCount(stateVector) {

    const regionCount = Math.sqrt(stateVector.length);

    if (!Number.isInteger(regionCount)) {

        throw new Error(
            `출신추적 상태벡터 길이가 제곱수가 아닙니다: ${stateVector.length}`
        );

    }

    return regionCount;

}


// ============================================
// (거주지역, 출신지역) → 상태번호
// ============================================

export function stateIndex(region, origin, regionCount) {

    return region * regionCount + origin;

}


// ============================================
// 상태번호 → (거주지역, 출신지역)
// ============================================

export function decodeState(index, regionCount) {

    return {

        region: Math.floor(index / regionCount),

        origin: index % regionCount

    };

}


// ============================================
// 상태번호 해석 객체 반환
// 디버깅, 지도 툴팁, 분석용
// ============================================

export function getStateInfo(index, regionCount) {

    const { region, origin } = decodeState(index, regionCount);

    return {

        index,

        region,

        origin

    };

}


// ============================================
// 전체 상태 개수
// ============================================

export function getStateCount(regionCount) {

    return regionCount * regionCount;

}


// ============================================
// 현재 상태가 출신추적 상태인지
// ============================================

export function isOriginState(vectorLength, regionCount) {

    return vectorLength === regionCount * regionCount;

}


// ============================================
// 일반 전이행렬
// ↓
// 출신추적 블록행렬
//
// P[to][from]
// = from 지역 사람이 to 지역으로 이동할 확률
// ============================================

export function buildOriginMatrix(P) {

    const n = P.length;

    const size = getStateCount(n);

    const B = zeroMatrix(size, size);

    for (let origin = 0; origin < n; origin++) {

        for (let from = 0; from < n; from++) {

            for (let to = 0; to < n; to++) {

                const row = stateIndex(to, origin, n);

                const col = stateIndex(from, origin, n);

                B[row][col] = P[to][from];

            }

        }

    }

    return B;

}


// ============================================
// 17 → 289
// 초기에는 모두 자기 지역 출신
//
// mode = "identity"
// 현재 지역 = 출신 지역으로 초기화
// ============================================

export function expandPopulation(population, mode = "identity") {

    if (mode !== "identity") {

        throw new Error(`지원하지 않는 초기 출신분포 모드입니다: ${mode}`);

    }

    const n = population.length;

    const result = new Array(getStateCount(n)).fill(0);

    for (let region = 0; region < n; region++) {

        result[

            stateIndex(region, region, n)

        ] = population[region];

    }

    return result;

}


// ============================================
// 289 → 17
// 거주지역별 총인구
// ============================================

export function compressPopulation(stateVector, regionCount = inferRegionCount(stateVector)) {

    const result = new Array(regionCount).fill(0);

    for (let region = 0; region < regionCount; region++) {

        for (let origin = 0; origin < regionCount; origin++) {

            result[region] +=

                stateVector[

                    stateIndex(region, origin, regionCount)

                ];

        }

    }

    return result;

}


// ============================================
// 특정 출신의 전국 분포
// origin: 출신 지역 index
// ============================================

export function getOriginPopulation(

    stateVector,

    origin,

    regionCount = inferRegionCount(stateVector)

) {

    const result = new Array(regionCount).fill(0);

    for (let region = 0; region < regionCount; region++) {

        result[region] =

            stateVector[

                stateIndex(region, origin, regionCount)

            ];

    }

    return result;

}


// ============================================
// 특정 지역 거주자의 출신 구성
// region: 현재 거주 지역 index
// ============================================

export function getRegionComposition(

    stateVector,

    region,

    regionCount = inferRegionCount(stateVector)

) {

    const result = new Array(regionCount).fill(0);

    for (let origin = 0; origin < regionCount; origin++) {

        result[origin] =

            stateVector[

                stateIndex(region, origin, regionCount)

            ];

    }

    return result;

}


// ============================================
// Data.origin 초기화
// transition.js와 연결
// ============================================

export function initializeOriginData() {

    Data.origin.P = buildOriginMatrix(Data.P);

    Data.origin.D = buildOriginMatrix(Data.D);

    Data.origin.M = buildOriginMatrix(Data.M);

    Data.origin.population = expandPopulation(Data.population);

}
