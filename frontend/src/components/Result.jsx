import React, { useEffect, useState } from "react";
import axios from "axios";
import "../styles/upload.scss";

export default function Result({ name, value, minimum }) {
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (!value) return;

    const valuesArray = Array.isArray(value) ? value : [value];

    setResults(Array(valuesArray.length).fill(undefined));

    valuesArray.forEach((v, idx) => {
      axios.post('http://localhost:5000/api/english/percentage', { text: v })
        .then(res => {
          setResults(prev => {
            const newResults = [...prev];
            newResults[idx] = res.data.result;
            return newResults;
          });
        })
        .catch(err => {
          console.error(err);
          setResults(prev => {
            const newResults = [...prev];
            newResults[idx] = 'Hiba a lekérésnél';
            return newResults;
          });
        });
    });
  }, [value]);

  const valuesArray = Array.isArray(value) ? value : [value];

  const allLoaded = results.length > 0 && results.every(r => r !== undefined);

  const stillLoading = results.some(r => r === undefined);

  return (
    <div className="containter">
      <div className="result-name"><h2>{name}</h2></div>
      <div className="result-text">
        {valuesArray.map((v, idx) => {
          const percent = Number(results[idx]);
          const shouldShow = results[idx] !== undefined && percent >= minimum;

          return (
            <div
              key={idx}
              className={`resultLine ${shouldShow ? '' : 'hidden'}`}
            >
              {results[idx] !== undefined && (
                <span
                  className={`percentafe-value p${Math.min(100, Math.max(0, Math.round(percent)))}`}
                >
                  {`${percent.toFixed(2).replace(/\.?0+$/, '')}%`}
                </span>
              )}

              {name === 'Caesar' && results[idx] !== undefined && (
                <span className="shift-info"> (Shift {idx+1})</span>
              )}

              {v}
            </div>
          );
        })}

        {stillLoading && <div className="loading">Loading...</div>}

        {allLoaded && results.every(r => Number(r) < minimum) && (
          <div className="no-match">No match found..</div>
        )}
      </div>
    </div>
  );
}
