import React from 'react'

export default function DescriptionSection({name, text}) {
  return (
    <>
      <div className="containter">
        <div className="description-name"><h1>{name}</h1></div>
        <div className="description-text">{text}</div>
      </div>
    </>
  )
}
