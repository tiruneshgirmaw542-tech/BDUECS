import React from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import LibrarySidebar from './LibrarySidebar'

const LibraryLayout = () => {
  return (
    <div className="min-h-screen bg-slate-50 grid grid-rows-[auto_1fr]">
      {/* 1. ናቫር ከላይ በራሱ ረድፍ ይቀመጣል */}
      <Navbar />

      {/* 2. ሳይድባር እና ዋናው ይዘት ከናቫሩ በታች ጎን ለጎን */}
      <div className="grid grid-cols-[16rem_1fr] overflow-hidden">
        <LibrarySidebar />
        
        <main className="p-6 bg-slate-50 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default LibraryLayout