import { useEffect } from 'react';
import { useUserAuth } from '../hooks/useUserContext';

const ProtectedRoute = ({ children }) => {
    const { user, loading } = useUserAuth();

    useEffect(() => {
        if (!loading && !user) {
            const redirectTo = `${window.location.origin}/login`;
            window.location.replace(redirectTo);
        }
    }, [user, loading]);

    if (loading) {
        return <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
            <div className='flex flex-col items-center justify-center space-y-4 p-6 rounded-lg shadow-lg'>
                <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                </div>
            </div>
        </div>;
    }

    if (!user) {
        return null; 
    }

    return children;
};

export default ProtectedRoute;
