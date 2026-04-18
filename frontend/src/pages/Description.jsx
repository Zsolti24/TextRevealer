import React from 'react';
import DescriptionSection from '../components/DescriptionSection';
import descriptions from '../constants/descriptions.json';

export default function Description() {
  return (
    <div className="description-page">
      {descriptions.map((item, index) => (
        <DescriptionSection 
          key={index} 
          name={item.name} 
          text={item.text} 
        />
      ))}
    </div>
  );
}
