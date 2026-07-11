// ============================================
// analysis.js
// Population Markov Simulator
// 출신추적 상태벡터 분석 모듈
// ============================================

import {
    compressPopulation,
    getOriginPopulation,
    getRegionComposition,
    stateIndex
} from "./blockMatrix.js";


// ============================================
// 289차원 상태벡터 → 지역별 총인구
// ============================================

export function getTotalPopulation(stateVector) {

    return compressPopulation(stateVector);

}


// ============================================
// 특정 출신의 전국 분포
// origin: 출신 지역 index
// ============================================

export function getOriginDistribution(stateVector, origin) {

    return getOriginPopulation(stateVector, origin);

}


// ============================================
// 특정 거주지역의 출신 구성
// region: 현재 거주 지역 index
// ============================================

export function getResidenceComposition(stateVector, region) {

    return getRegionComposition(stateVector, region);

}


// ============================================
// 지역별 정주민 수
// 정주민 = 현재 지역과 출신 지역이 같은 사람
// ============================================

export function getStayPopulation(stateVector) {

    const regionCount = Math.sqrt(stateVector.length);

    const stay = new Array(regionCount).fill(0);

    for (let region = 0; region < regionCount; region++) {

        stay[region] = stateVector[
            stateIndex(region, region, regionCount)
        ];

    }

    return stay;

}


// ============================================
// 지역별 이주민 수
// 이주민 = 해당 지역 총인구 - 정주민
// ============================================

export function getMigrationPopulation(stateVector) {

    const total = getTotalPopulation(stateVector);

    const stay = getStayPopulation(stateVector);

    return total.map((value, index) => value - stay[index]);

}


// ============================================
// 비율 계산 보조 함수
// ============================================

function safeRate(part, total) {

    if (total === 0) {

        return 0;

    }

    return part / total;

}


// ============================================
// 지역별 정주율
// ============================================

export function getStayRate(stateVector) {

    const total = getTotalPopulation(stateVector);

    const stay = getStayPopulation(stateVector);

    return total.map((value, index) =>
        safeRate(stay[index], value)
    );

}


// ============================================
// 지역별 이주율
// ============================================

export function getMigrationRate(stateVector) {

    const total = getTotalPopulation(stateVector);

    const migration = getMigrationPopulation(stateVector);

    return total.map((value, index) =>
        safeRate(migration[index], value)
    );

}


// ============================================
// 전체 정주민 수
// ============================================

export function getTotalStay(stateVector) {

    return getStayPopulation(stateVector)
        .reduce((sum, value) => sum + value, 0);

}


// ============================================
// 전체 이주민 수
// ============================================

export function getTotalMigration(stateVector) {

    return getMigrationPopulation(stateVector)
        .reduce((sum, value) => sum + value, 0);

}


// ============================================
// 전체 인구 수
// ============================================

export function getGrandTotal(stateVector) {

    return getTotalPopulation(stateVector)
        .reduce((sum, value) => sum + value, 0);

}


// ============================================
// 전체 정주율
// ============================================

export function getOverallStayRate(stateVector) {

    return safeRate(
        getTotalStay(stateVector),
        getGrandTotal(stateVector)
    );

}


// ============================================
// 전체 이주율
// ============================================

export function getOverallMigrationRate(stateVector) {

    return safeRate(
        getTotalMigration(stateVector),
        getGrandTotal(stateVector)
    );

}


// ============================================
// 두 지역별 벡터 비교
// after - before
// ============================================

export function compareVector(before, after) {

    return after.map((value, index) => value - before[index]);

}


// ============================================
// 두 상태벡터의 지역별 총인구 변화
// ============================================

export function comparePopulation(beforeState, afterState) {

    const before = getTotalPopulation(beforeState);

    const after = getTotalPopulation(afterState);

    return compareVector(before, after);

}


// ============================================
// 한 해의 분석 요약 생성
// history 원소: { year, state }
// ============================================

export function buildSummary(historyItem) {

    const { year, state } = historyItem;

    const population = getTotalPopulation(state);

    const stay = getStayPopulation(state);

    const migration = getMigrationPopulation(state);

    const stayRate = getStayRate(state);

    const migrationRate = getMigrationRate(state);

    return {

        year,

        state,

        population,

        stay,

        migration,

        stayRate,

        migrationRate,

        totalPopulation: getGrandTotal(state),

        totalStay: getTotalStay(state),

        totalMigration: getTotalMigration(state),

        overallStayRate: getOverallStayRate(state),

        overallMigrationRate: getOverallMigrationRate(state)

    };

}


// ============================================
// 전체 history 분석
// simulate() 결과의 history를 넣으면 됨
// ============================================

export function analyzeHistory(history) {

    return history.map(item => buildSummary(item));

}


// ============================================
// 특정 연도의 특정 지역 상세 분석
// summary: buildSummary() 결과
// region: 지역 index
// ============================================

export function getRegionDetail(summary, region) {

    const stateVector = summary.state;

    const composition = getResidenceComposition(stateVector, region);

    const total = summary.population[region];

    const compositionRate = composition.map(value =>
        safeRate(value, total)
    );

    return {

        year: summary.year,

        region,

        total,

        stay: summary.stay[region],

        migration: summary.migration[region],

        stayRate: summary.stayRate[region],

        migrationRate: summary.migrationRate[region],

        composition,

        compositionRate

    };

}


// ============================================
// 특정 출신의 전국 분포 상세 분석
// summary: buildSummary() 결과
// origin: 출신 지역 index
// ============================================

export function getOriginDetail(summary, origin) {

    const stateVector = summary.state;

    const distribution = getOriginDistribution(stateVector, origin);

    const total = distribution.reduce(
        (sum, value) => sum + value,
        0
    );

    const distributionRate = distribution.map(value =>
        safeRate(value, total)
    );

    return {

        year: summary.year,

        origin,

        total,

        distribution,

        distributionRate

    };

}


// ============================================
// 특정 지역의 시간 변화 추출
// analyzedHistory: analyzeHistory() 결과
// region: 지역 index
// ============================================

export function getRegionTrend(analyzedHistory, region) {

    return analyzedHistory.map(summary => ({

        year: summary.year,

        population: summary.population[region],

        stay: summary.stay[region],

        migration: summary.migration[region],

        stayRate: summary.stayRate[region],

        migrationRate: summary.migrationRate[region]

    }));

}


// ============================================
// 전체 정주율 / 이주율 시간 변화
// ============================================

export function getOverallTrend(analyzedHistory) {

    return analyzedHistory.map(summary => ({

        year: summary.year,

        totalPopulation: summary.totalPopulation,

        totalStay: summary.totalStay,

        totalMigration: summary.totalMigration,

        overallStayRate: summary.overallStayRate,

        overallMigrationRate: summary.overallMigrationRate

    }));

}