import { useNetworkState } from 'expo-network';

/** Whether the phone has a connection. Unknown counts as yes. */
export const useOnline = () => { const n = useNetworkState(); return n.isConnected !== false && n.isInternetReachable !== false; };
/** Everything is on the phone already. */
export const keepOffline = () => {};
/** The installed app gets new versions from its store. */
export const followNew = () => () => {};
