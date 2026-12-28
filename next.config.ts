import type {NextConfig} from 'next';export default{images:{remotePatterns:[{protocol:'https',hostname:'**'},{protocol:'http',hostname:'**'}]}} satisfies NextConfig;
