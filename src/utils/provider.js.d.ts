declare function getModuleInfo(): Record<string, unknown>;
declare function greet(name: string): void;
declare const VERSION: string;

export { greet, VERSION };
export default getModuleInfo;
