/**
 * 方法队列系统
 * 用于在地图初始化完成前缓存方法调用
 */

/**
 * 待处理方法队列项
 */
export interface PendingMethod {
  name: string;
  args: any[];
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}

/**
 * 创建安全的方法执行器，确保地图初始化完成后再执行方法
 * @param methodName 方法名称
 * @param method 实际执行的方法
 * @param isMapReady 地图是否就绪的引用
 * @param mapInstance 地图实例的引用
 * @param pendingMethodQueue 待处理方法队列的引用
 * @param executePendingMethods 执行待处理方法的函数
 * @returns 包装后的安全方法
 */
export const createSafeMethod = <T extends (...args: any[]) => any>(
  methodName: string,
  method: T,
  isMapReady: { value: boolean },
  mapInstance: { value: any },
  pendingMethodQueue: { value: PendingMethod[] },
  executePendingMethods: () => Promise<void>
): T => {
  return ((...args: Parameters<T>) => {
    return new Promise((resolve, reject) => {
      // 如果地图已经初始化完成，直接执行方法
      if (isMapReady.value && mapInstance.value) {
        try {
          const result = method(...args);
          // 如果方法返回Promise，等待其完成
          if (result && typeof result.then === "function") {
            result.then(resolve).catch(reject);
          } else {
            resolve(result);
          }
        } catch (error) {
          reject(error);
        }
      } else {
        // 如果地图未初始化，将方法加入队列
        console.log(`地图未初始化完成，将方法 ${methodName} 加入队列`);
        pendingMethodQueue.value.push({
          name: methodName,
          args: args as any[],
          resolve,
          reject,
        });
      }
    });
  }) as T;
};

