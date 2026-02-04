export const ENV_CONFIG = {
    production: {
        baseUrl: 'https://store.hanssem.com',
        mallUrl: 'https://mall.hanssem.com'
    },
    staging: {
        baseUrl: 'https://stg-store.hanssem.com',
        mallUrl: 'https://stagemall.hanssem.com'
    }
};

export type Environment = keyof typeof ENV_CONFIG;

export const getEnv = (): Environment => {
    const env = (process.env.ENV || 'staging').toLowerCase();
    return (env === 'prod' || env === 'production') ? 'production' : 'staging';
};

export const getConfig = () => {
    return ENV_CONFIG[getEnv()];
};
