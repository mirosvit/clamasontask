import { Task, SystemBreak, MapSector, DBItem, SystemConfig, MapObstacle } from '../types/appTypes';
import { calculateAStarDistance } from './pathfinding';

// Add missing type exports for analytics filters
export type FilterMode = 'TODAY' | 'YESTERDAY' | 'WEEK' | 'MONTH' | 'CUSTOM';
export type SourceFilter = 'ALL' | 'PROD' | 'LOG' | 'ACTIVITY';
export type ShiftFilter = 'ALL' | 'DAY' | 'NIGHT';

export interface AnalyticsFilters {
    mode: FilterMode;
    source: SourceFilter;
    shift: ShiftFilter;
    customStart?: string;
    customEnd?: string;
}

export interface DrivingStats {
    fullDist: number;
    emptyDist: number;
    fullRides: number;
    emptyRides: number;
    efficiency: number;
}

export interface WorkerStats {
    id: string;
    name: string;
    index: number;
    tasksDone: number;
    pureWorkMinutes: number;
    utilizationPercent: number;
    performanceRatio: number;
    avgReactionSeconds: number;
    fullDistMeters: number;
    emptyDistMeters: number;
    logEfficiency: number;
    confidenceRating: number;
    totalRides: number;
    invalidTasksCount: number;
}

/**
 * Vypočíta čas, ktorý bol počas trvania úlohy blokovaný prestávkami alebo inventúrou.
 */
export const calculateBlockedTime = (
    startTime: number, 
    endTime: number, 
    systemBreaks: SystemBreak[], 
    inventoryHistory?: { start: number; end?: number }[]
): number => {
    let totalBlocked = 0;
    
    // 1. Systémové prestávky
    systemBreaks.forEach(br => {
        const overlapStart = Math.max(startTime, br.start);
        const overlapEnd = Math.min(endTime, br.end || endTime);
        if (overlapEnd > overlapStart) totalBlocked += (overlapEnd - overlapStart);
    });

    // 2. História blokovania inventúrou (ak existuje)
    if (inventoryHistory && inventoryHistory.length > 0) {
        inventoryHistory.forEach(session => {
            const overlapStart = Math.max(startTime, session.start);
            const overlapEnd = Math.min(endTime, session.end || endTime);
            if (overlapEnd > overlapStart) totalBlocked += (overlapEnd - overlapStart);
        });
    }

    return totalBlocked;
};

/**
 * Hlavné jadro analytického výpočtu (Pure JS function).
 */
export const runAnalyticsEngine = (
    dataset: Task[],
    systemBreaks: SystemBreak[],
    mapSectors: MapSector[],
    workplaces: DBItem[],
    logisticsOperations: DBItem[],
    mapObstacles: MapObstacle[],
    systemConfig: SystemConfig,
    resolveName: (username?: string | null) => string
) => {
    const VZV_SPEED_KMH = systemConfig.vzvSpeed || 8;
    const VZV_SPEED_MPM = (VZV_SPEED_KMH * 1000) / 60;
    const VZV_SPEED_MPS = VZV_SPEED_KMH / 3.6;
    const SHIFT_MINUTES = 450;

    const distanceCache = new Map<string, number>();
    const getCachedAStar = (p1: {x: number, y: number}, p2: {x: number, y: number}, id1: string, id2: string) => {
        const key = id1 < id2 ? `${id1}_${id2}` : `${id2}_${id1}`;
        if (distanceCache.has(key)) return distanceCache.get(key)!;
        const d = calculateAStarDistance(p1, p2, mapObstacles);
        distanceCache.set(key, d);
        return d;
    };

    const workerTaskMap: Record<string, Task[]> = {};
    const hourlyLoad: Record<number, { prod: number, log: number, activity: number }> = {};
    for (let h = 5; h <= 23; h++) { hourlyLoad[h] = { prod: 0, log: 0, activity: 0 }; }

    const workplaceLoad: Record<string, { load: number, pal: number, taskRequests: number }> = {};
    const highRunnerLoad: Record<string, { load: number, pal: number, taskRequests: number }> = {};
    const missingPartsMap: Record<string, number> = {};

    let activityTotalTasks = 0;
    let activityCompletedTasks = 0;
    let activityTotalMs = 0;
    let activityTimedCount = 0;
    const activityNameMap: Record<string, { name: string; count: number; completedCount: number; totalMs: number }> = {};
    const activityWorkerMap: Record<string, { id: string; name: string; count: number; totalMs: number }> = {};

    let globalRealErrors = 0, globalFalseAlarms = 0, globalAuditedCount = 0;

    const prodDriving: DrivingStats = { fullDist: 0, emptyDist: 0, fullRides: 0, emptyRides: 0, efficiency: 0 };
    const logDriving: DrivingStats = { fullDist: 0, emptyDist: 0, fullRides: 0, emptyRides: 0, efficiency: 0 };

    dataset.forEach(t => {
        if (t.isDone && t.completedBy) {
            if (!workerTaskMap[t.completedBy]) workerTaskMap[t.completedBy] = [];
            workerTaskMap[t.completedBy].push(t);
        }

        const refTime = t.completedAt || t.createdAt || 0;
        const hour = new Date(refTime).getHours();
        if (hour >= 5 && hour <= 23) {
            const points = (t.quantityUnit === 'pallet' ? parseFloat((t.quantity || '0').replace(',', '.')) : 1) || 1;
            if (t.isActivity) hourlyLoad[hour].activity += points;
            else if (t.isLogistics) hourlyLoad[hour].log += points; 
            else hourlyLoad[hour].prod += points;
        }

        if (t.isActivity) {
            activityTotalTasks++;
            if (t.isDone) activityCompletedTasks++;
            const execMs = (t.startedAt && t.completedAt)
                ? Math.max((t.completedAt - t.startedAt) - calculateBlockedTime(t.startedAt, t.completedAt, systemBreaks, t.inventoryHistory), 0)
                : 0;
            if (t.startedAt && t.completedAt) {
                activityTotalMs += execMs;
                activityTimedCount++;
            }
            const actName = (t.partNumber || t.text || 'SUPPORT ACTIVITY').trim().toUpperCase();
            if (!activityNameMap[actName]) {
                activityNameMap[actName] = { name: actName, count: 0, completedCount: 0, totalMs: 0 };
            }
            activityNameMap[actName].count++;
            if (t.isDone) activityNameMap[actName].completedCount++;
            activityNameMap[actName].totalMs += execMs;

            if (t.isDone && t.completedBy) {
                if (!activityWorkerMap[t.completedBy]) {
                    activityWorkerMap[t.completedBy] = { id: t.completedBy, name: resolveName(t.completedBy), count: 0, totalMs: 0 };
                }
                activityWorkerMap[t.completedBy].count++;
                activityWorkerMap[t.completedBy].totalMs += execMs;
            }
        }

        if (t.auditResult) {
            globalAuditedCount++;
            if (t.auditResult === 'NOK') globalRealErrors++; else globalFalseAlarms++;
        }
        if (t.isMissing && t.partNumber) {
            missingPartsMap[t.partNumber] = (missingPartsMap[t.partNumber] || 0) + 1;
        }
    });

    const workerStatsList: WorkerStats[] = Object.entries(workerTaskMap).map(([uid, workerTasks]) => {
        const sorted = [...workerTasks].sort((a, b) => (a.completedAt || 0) - (b.completedAt || 0));
        let wFull = 0, wEmpty = 0, wTransit = 0, wExecMs = 0, wTargetMin = 0, wActualMin = 0, wReactMs = 0, wReactCount = 0, wMissing = 0, wRealErr = 0, wRides = 0, wInvalid = 0;
        const daysWorked = new Set<string>();
        let lastPoint: { x: number, y: number, id: string } | null = null;

        sorted.forEach(task => {
            if (task.completedAt) daysWorked.add(new Date(task.completedAt).toLocaleDateString());
            const loadMultiplier = (task.quantityUnit === 'pallet') ? parseFloat((task.quantity || '1').replace(',', '.')) : 1;

            if (!task.isLogistics && !task.isActivity && task.workplace) {
                if (!workplaceLoad[task.workplace]) workplaceLoad[task.workplace] = { load: 0, pal: 0, taskRequests: 0 };
                workplaceLoad[task.workplace].load += loadMultiplier; workplaceLoad[task.workplace].taskRequests++;
                if (task.quantityUnit === 'pallet') workplaceLoad[task.workplace].pal += loadMultiplier;
                if (task.partNumber) {
                    if (!highRunnerLoad[task.partNumber]) highRunnerLoad[task.partNumber] = { load: 0, pal: 0, taskRequests: 0 };
                    highRunnerLoad[task.partNumber].load += loadMultiplier; highRunnerLoad[task.partNumber].taskRequests++;
                    if (task.quantityUnit === 'pallet') highRunnerLoad[task.partNumber].pal += loadMultiplier;
                }
            }

            let oneWayD = 0;
            if (task.isActivity) {
                wTargetMin += (task.standardTime || 2.0);
            } else if (task.isLogistics) {
                // PRIORITA: Dynamický výpočet medzi sektormi (ak existujú - dôležité pre ŠROT)
                if (task.sourceSectorId && task.targetSectorId) {
                    const s1 = mapSectors.find(s => s.id === task.sourceSectorId);
                    const s2 = mapSectors.find(s => s.id === task.targetSectorId);
                    if (s1 && s2) {
                        oneWayD = getCachedAStar({x: s1.coordX, y: s1.coordY}, {x: s2.coordX, y: s2.coordY}, s1.id, s2.id);
                        if (lastPoint) {
                            wTransit += getCachedAStar({x: lastPoint.x, y: lastPoint.y}, {x: s1.coordX, y: s1.coordY}, lastPoint.id, s1.id);
                        }
                        lastPoint = { x: s2.coordX, y: s2.coordY, id: s2.id };
                    }
                } 
                
                // FALLBACK: Statická vzdialenosť z operácie
                if (oneWayD === 0) {
                    const op = logisticsOperations.find(o => o.value === task.workplace);
                    if (op) {
                        oneWayD = op.distancePx ? (op.distancePx / 10) : 0;
                        if (lastPoint && op.coordX !== undefined) {
                            wTransit += getCachedAStar({x: lastPoint.x, y: lastPoint.y}, {x: op.coordX, y: op.coordY || 0}, lastPoint.id, op.id);
                        }
                        if (op.coordX !== undefined) lastPoint = { x: op.coordX, y: op.coordY || 0, id: op.id };
                    }
                }

                if (oneWayD > 0) {
                   const opData = logisticsOperations.find(o => o.value === task.workplace);
                   wTargetMin += ((opData?.standardTime || 2.0) * loadMultiplier) + (oneWayD / VZV_SPEED_MPM);
                }

            } else {
                // Výroba
                const wp = workplaces.find(w => w.value === task.workplace);
                if (wp) {
                    let startPt: {x: number, y: number, id: string} | null = null;
                    if (task.pickedFromSectorId) {
                        const s = mapSectors.find(sx => sx.id === task.pickedFromSectorId);
                        if (s) startPt = { x: s.coordX, y: s.coordY, id: s.id };
                    }
                    if (lastPoint && startPt) {
                        wTransit += getCachedAStar({x: lastPoint.x, y: lastPoint.y}, {x: startPt.x, y: startPt.y}, lastPoint.id, startPt.id);
                    }
                    if (startPt) {
                        oneWayD = getCachedAStar({x: startPt.x, y: startPt.y}, {x: wp.coordX || 0, y: wp.coordY || 0}, startPt.id, wp.id);
                    }
                    wTargetMin += ((wp.standardTime || 2.0) * loadMultiplier) + (oneWayD / VZV_SPEED_MPM);
                    lastPoint = { x: wp.coordX || 0, y: wp.coordY || 0, id: wp.id };
                }
            }

            if (task.startedAt && task.completedAt) {
                const realMs = Math.max((task.completedAt - task.startedAt) - calculateBlockedTime(task.startedAt, task.completedAt, systemBreaks, task.inventoryHistory), 0);
                const actualMin = realMs / 60000;
                if (actualMin < 0.5) wInvalid++;
                else {
                    const floored = Math.max(actualMin, 1.0);
                    wActualMin += floored;
                    wExecMs += realMs;
                }
            }

            if (oneWayD > 0) {
                const durS = ((task.completedAt || 0) - (task.startedAt || task.createdAt || 0)) / 1000;
                const trips = Math.min(Math.max(1, Math.floor(loadMultiplier)), Math.max(1, Math.round((durS * VZV_SPEED_MPS) / (2 * oneWayD))));
                const fD = trips * oneWayD, eD = (trips > 1 ? (trips - 1) * oneWayD : 0);
                wFull += fD; wEmpty += eD; wRides += (trips * 2 - 1);
                const targetDrive = task.isLogistics ? logDriving : prodDriving;
                targetDrive.fullDist += fD; targetDrive.emptyDist += eD; targetDrive.fullRides += trips; targetDrive.emptyRides += (trips > 1 ? trips - 1 : 0);
            } else wRides++;

            if (task.createdAt && task.startedAt && task.startedAt > task.createdAt) { wReactMs += (task.startedAt - task.createdAt); wReactCount++; }
            if (task.isMissing) { wMissing++; if (task.auditResult === 'NOK') wRealErr++; }
        });

        const nDays = Math.max(daysWorked.size, 1), pureM = wExecMs / 60000;
        const util = (pureM * 1.15 / (nDays * SHIFT_MINUTES)) * 100;
        const perf = wActualMin > 0 ? Math.min((wTargetMin / wActualMin) * 100, 200) : 0;
        const conf = wMissing > 0 ? ((wMissing - wRealErr) / wMissing) * 100 : 100;
        const logEff = (wFull + wEmpty + wTransit) > 0 ? (wFull / (wFull + wEmpty + wTransit)) * 100 : 50;

        return {
            id: uid, name: resolveName(uid), tasksDone: workerTasks.length, pureWorkMinutes: pureM, utilizationPercent: util,
            performanceRatio: perf, avgReactionSeconds: wReactCount > 0 ? (wReactMs / wReactCount) / 1000 : 0,
            fullDistMeters: wFull, emptyDistMeters: wEmpty + wTransit, logEfficiency: logEff, confidenceRating: conf,
            totalRides: wRides, invalidTasksCount: wInvalid,
            index: parseFloat(((conf/100)*3 + (Math.min(util,100)/100)*2.5 + (Math.min(perf,200)/200)*2 + (logEff/100)*1).toFixed(1))
        };
    });

    prodDriving.efficiency = (prodDriving.fullDist + prodDriving.emptyDist) > 0 ? (prodDriving.fullDist / (prodDriving.fullDist + prodDriving.emptyDist)) * 100 : 0;
    logDriving.efficiency = (logDriving.fullDist + logDriving.emptyDist) > 0 ? (logDriving.fullDist / (logDriving.fullDist + logDriving.emptyDist)) * 100 : 0;

    return {
        globalStats: {
            totalTasks: dataset.length,
            totalPhysicalRides: workerStatsList.reduce((a, b) => a + b.totalRides, 0),
            totalFullDist: prodDriving.fullDist + logDriving.fullDist,
            totalEmptyDist: prodDriving.emptyDist + logDriving.emptyDist,
            globalEfficiency: (prodDriving.fullDist + logDriving.fullDist + prodDriving.emptyDist + logDriving.emptyDist) > 0 ? ((prodDriving.fullDist + logDriving.fullDist) / (prodDriving.fullDist + logDriving.fullDist + prodDriving.emptyDist + logDriving.emptyDist)) * 100 : 0
        },
        workerStats: workerStatsList,
        charts: {
            hourly: Object.entries(hourlyLoad).map(([h, d]) => ({ hour: parseInt(h), label: `${h}h`, production: d.prod, logistics: d.log, activity: d.activity })),
            highRunners: Object.entries(highRunnerLoad).map(([k, v]) => ({ partNumber: k, ...v })).sort((a,b) => b.load - a.load).slice(0, 3),
            workplaces: Object.entries(workplaceLoad).map(([k, v]) => ({ workplace: k, ...v })).sort((a,b) => b.load - a.load).slice(0, 3)
        },
        qualityStats: {
            realErrorsCount: globalRealErrors, falseAlarmsCount: globalFalseAlarms, totalAuditedMissing: globalAuditedCount,
            topMissingParts: Object.entries(missingPartsMap).map(([p, c]) => ({ partNumber: p, count: c })).sort((a,b) => b.count - a.count).slice(0, 3)
        },
        drivingStats: { production: prodDriving, logistics: logDriving },
        activityStats: {
            totalTasks: activityTotalTasks,
            completedTasks: activityCompletedTasks,
            totalMinutes: activityTotalMs / 60000,
            avgMinutes: activityTimedCount > 0 ? (activityTotalMs / activityTimedCount) / 60000 : 0,
            topActivities: Object.values(activityNameMap)
                .map(a => ({ name: a.name, count: a.count, completedCount: a.completedCount, totalMinutes: a.totalMs / 60000 }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 5),
            byWorker: Object.values(activityWorkerMap)
                .map(w => ({ id: w.id, name: w.name, count: w.count, totalMinutes: w.totalMs / 60000 }))
                .sort((a, b) => b.count - a.count)
        }
    };
};