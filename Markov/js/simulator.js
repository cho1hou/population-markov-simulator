// ============================================
// simulator.js
// Population Markov Simulator
// 범용 마르코프 시뮬레이션 엔진
// ============================================

import { multiplyMatrixVector } from "./matrix.js";


// ============================================
// 내부 함수
// 두 상태벡터의 최대 변화량
// ============================================

function maxDifference(a, b) {

    let diff = 0;

    for (let i = 0; i < a.length; i++) {

        const d = Math.abs(a[i] - b[i]);

        if (d > diff) {

            diff = d;

        }

    }

    return diff;

}


// ============================================
// 1 Step 진행
// ============================================

export function step(P, state) {

    return multiplyMatrixVector(P, state);

}


// ============================================
// N년 시뮬레이션
// ============================================

export function simulate(P, initialState, years) {

    const history = [];

    let current = [...initialState];

    history.push({

        year: 0,

        state: [...current]

    });

    for (let year = 1; year <= years; year++) {

        current = step(P, current);

        history.push({

            year,

            state: [...current]

        });

    }

    return {

        history,

        finalState: [...current],

        years,

        dimension: current.length

    };

}


// ============================================
// Callback 지원
// (지도, 그래프, 애니메이션)
// ============================================

export function simulateWithCallback(

    P,

    initialState,

    years,

    callback

) {

    let current = [...initialState];

    callback({

        year: 0,

        state: [...current]

    });

    for (let year = 1; year <= years; year++) {

        current = step(P, current);

        callback({

            year,

            state: [...current]

        });

    }

    return [...current];

}


// ============================================
// 정상분포 근사
// ============================================

export function simulateUntil(

    P,

    initialState,

    tolerance = 1e-8,

    maxIteration = 1000

) {

    const history = [];

    let current = [...initialState];

    history.push({

        year: 0,

        state: [...current]

    });

    for (

        let iteration = 1;

        iteration <= maxIteration;

        iteration++

    ) {

        const next = step(P, current);

        history.push({

            year: iteration,

            state: [...next]

        });

        if (

            maxDifference(current, next)

            <

            tolerance

        ) {

            return {

                history,

                finalState: [...next],

                iterations: iteration,

                converged: true,

                dimension: next.length

            };

        }

        current = next;

    }

    return {

        history,

        finalState: [...current],

        iterations: maxIteration,

        converged: false,

        dimension: current.length

    };

}