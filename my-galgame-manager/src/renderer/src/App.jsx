import React, { useState, useEffect } from 'react'
import './App.scss'

function App() {
  const [games, setGames] = useState([]);

  useEffect(() => {
    const fetchLocalData = async () => {
      const localGames = await window.api.loadGames();
      if (localGames && localGames.length > 0) {
        setGames(localGames);
      }
    };
    fetchLocalData();
  }, []);

  const handleLaunch = (game) => {
    window.api.launchGame(game.exePath);
  }

  const handleAddGame = async () => {
    const exePath = await window.api.selectExe();
    if (exePath) {
      const pathParts = exePath.split('\\');
      const defaultName = pathParts[pathParts.length - 1].replace('.exe', '');
      const newGame = {
        id: Date.now(),
        name: defaultName,
        cover: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400", 
        exePath: exePath
      };
      const updatedGamesList = [...games, newGame];
      setGames(updatedGamesList);
      window.api.saveGames(updatedGamesList);
    }
  }

  const handleDelete = (id, e) => {
    e.stopPropagation(); 
    if (window.confirm('确定要从管理器中移除这个游戏吗？')) {
      const updatedGames = games.filter(g => g.id !== id);
      setGames(updatedGames);
      window.api.saveGames(updatedGames);
    }
  }

  // 修复后的编辑逻辑
  const handleEdit = async (id, e) => {
    e.stopPropagation(); 
    const gameToEdit = games.find(g => g.id === id);

    // 1. 修改名字逻辑优化：点击取消或留空时，保留原名，不再直接 return 中断
    const inputName = window.prompt("请输入新的游戏名称 (点击取消则不修改):", gameToEdit.name);
    const finalName = (inputName !== null && inputName.trim() !== "") ? inputName : gameToEdit.name;

    // 2. 修改封面逻辑
    let newCover = gameToEdit.cover;
    if (window.confirm("是否要选择一张本地图片作为游戏大图？(点击取消则保留原图)")) {
      try {
        const imagePath = await window.api.selectImage();
        if (imagePath) {
          newCover = `file://${imagePath.replace(/\\/g, '/')}`;
        }
      } catch (error) {
        console.error("图片选择失败，请确认主进程已暴露 selectImage 接口", error);
        alert("图片选择失败，请按 F12 查看控制台报错。");
      }
    }

    // 3. 更新保存
    const updatedGames = games.map(g => 
      g.id === id ? { ...g, name: finalName, cover: newCover } : g
    );
    setGames(updatedGames);
    window.api.saveGames(updatedGames);
  }

  // --- UI 美化部分 ---
  return (
    <div className="app-container">
      {/* 顶部导航区 */}
      <div className="header">
        <h1>Galgame Library</h1>
        <button className="btn-add" onClick={handleAddGame}>
          + 添加游戏
        </button>
      </div>
      
      {/* 游戏卡片网格 */}
      <div className="game-grid">
        {games.map(game => (
          <div 
            key={game.id} 
            className="game-card"
            onClick={() => handleLaunch(game)}
          >
            {/* 封面图 */}
            <div className="cover-wrapper">
              <img src={game.cover} alt={game.name} />
              <div className="gradient-overlay" />
            </div>

            {/* 游戏名称 */}
            <div className="info-area">
              <div className="game-name" title={game.name}>
                {game.name}
              </div>
            </div>

            {/* 操作按钮区 (毛玻璃质感) */}
            <div className="action-buttons">
              <button 
                className="btn-icon btn-edit"
                onClick={(e) => handleEdit(game.id, e)}
                title="编辑"
              >
                ✏️
              </button>
              <button 
                className="btn-icon btn-delete"
                onClick={(e) => handleDelete(game.id, e)}
                title="删除"
              >
                ✖
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default App