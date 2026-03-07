import React from 'react';

interface LogoProps {
    className?: string;
}

export const HLBrandLogo: React.FC<LogoProps> = ({ className = "w-32 h-auto" }) => {
    return (
        <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 400 240" 
            className={className}
        >
            <defs>
                <linearGradient id="hl-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#E62525" />
                    <stop offset="50%" stopColor="#A31F4D" />
                    <stop offset="100%" stopColor="#3B2685" />
                </linearGradient>
                <linearGradient id="l-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#3B2685" />
                    <stop offset="100%" stopColor="#1E3A8A" />
                </linearGradient>
                
                <mask id="truck-cutout">
                    <rect width="400" height="240" fill="white" />
                    {/* The truck shape to cut out from the letters (fill black hides it) */}
                    <g transform="skewX(-15) translate(195, 95)">
                        {/* Cutout gap before truck */}
                        <path d="M-10,15 h20 v30 h-20 Z" fill="black" />
                        
                        {/* Truck cabin silhouette */}
                        <path d="M10,-10 Q35,-10 45,15 L50,45 Q50,55 40,55 L-20,55 Z" fill="black" />
                        
                        {/* Wheels cutout */}
                        <circle cx="0" cy="55" r="14" fill="black" />
                        <circle cx="35" cy="55" r="14" fill="black" />
                    </g>
                </mask>
            </defs>
            
            <g mask="url(#truck-cutout)">
                <g transform="skewX(-15) translate(80, 50)">
                    {/* Speed Lines (Red) */}
                    <path d="M-50,25 h20 a10,10 0 0,1 0,20 h-20 a10,10 0 0,1 0,-20 Z" fill="#E62525" />
                    <circle cx="-55" cy="65" r="10" fill="#E62525" />
                    <path d="M-30,55 h30 a10,10 0 0,1 0,20 h-30 a10,10 0 0,1 0,-20 Z" fill="#E62525" />
                    <path d="M-40,85 h40 a10,10 0 0,1 0,20 h-40 a10,10 0 0,1 0,-20 Z" fill="#E62525" />
                    <circle cx="-35" cy="125" r="10" fill="#E62525" />
                    <path d="M-15,115 h20 a10,10 0 0,1 0,20 h-20 a10,10 0 0,1 0,-20 Z" fill="#E62525" />

                    {/* Letter H Left Bar */}
                    <rect x="0" y="25" width="40" height="110" rx="4" fill="#E62525" />
                    
                    {/* Letter H Right Bar */}
                    <rect x="75" y="25" width="40" height="110" rx="4" fill="url(#hl-gradient)" />
                    
                    {/* Letter H Horizontal connection */}
                    <rect x="35" y="65" width="100" height="35" fill="url(#hl-gradient)" />

                    {/* Letter L base connecting to gradient */}
                    <rect x="155" y="25" width="40" height="110" rx="4" fill="url(#l-gradient)" />
                    <rect x="155" y="100" width="85" height="35" rx="4" fill="#1E3A8A" />
                </g>
            </g>
            
            {/* White truck inner details */}
            <g transform="skewX(-15) translate(275, 145)">
                {/* Truck window */}
                <path d="M3,-2 Q20,-2 27,10 L15,10 Z" fill="white" />
                
                {/* Wheel inner circles */}
                <circle cx="-15" cy="5" r="6" fill="#1E3A8A" />
                <circle cx="20" cy="5" r="6" fill="#1E3A8A" />
                <circle cx="-15" cy="5" r="3" fill="white" />
                <circle cx="20" cy="5" r="3" fill="white" />
                
                {/* Speed lines trailing from the truck */}
                <path d="M-35,-20 h15 a3,3 0 0,1 0,6 h-15 a3,3 0 0,1 0,-6 Z" fill="white" />
                <path d="M-30,-10 h10 a3,3 0 0,1 0,6 h-10 a3,3 0 0,1 0,-6 Z" fill="white" />
            </g>
        </svg>
    );
};
